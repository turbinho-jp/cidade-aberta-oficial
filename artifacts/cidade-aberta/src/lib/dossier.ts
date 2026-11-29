/**
 * Dossiê de Cobrança: documento imprimível (ou "Salvar como PDF") com os dados da demanda, para
 * protocolo formal na prefeitura. Abre numa nova aba com a caixa de impressão.
 *
 * Todo texto vindo da API passa por `esc` antes de entrar no HTML (título, descrição, nomes...).
 * Nenhum script inline: o botão e a impressão são ligados por quem abre a janela.
 */
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { DemandDetail, TimelineEvent } from "@workspace/api-client-react";
import { STATUS_LABELS, PRIORITY_LABELS } from "@/lib/constants";
import { getCategorySla } from "@/lib/sla";
import { daysOpen } from "@/lib/abandonment";
import { PRIORITY_QUORUM } from "@/lib/quorum";

const esc = (v: unknown): string =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const fmtDateTime = (iso: string) => {
  const d = new Date(iso);
  return Number.isFinite(d.getTime()) ? format(d, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR }) : "—";
};
const fmtDate = (iso?: string | null) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isFinite(d.getTime()) ? format(d, "dd/MM/yyyy", { locale: ptBR }) : "—";
};
const statusLabel = (s?: string | null) => (s ? STATUS_LABELS[s] ?? s : "—");

function timelineTitle(e: TimelineEvent): string {
  if (e.statusTo) {
    return e.statusFrom
      ? `Status alterado: ${statusLabel(e.statusFrom)} → ${statusLabel(e.statusTo)}`
      : `Status: ${statusLabel(e.statusTo)}`;
  }
  return e.event;
}

export function buildDossierHtml(
  demand: DemandDetail,
  timeline: TimelineEvent[],
  opts: { origin: string; now?: Date } = { origin: "" },
): string {
  const now = opts.now ?? new Date();
  const days = daysOpen(demand.createdAt, now.getTime());
  const sla = getCategorySla(demand.category?.name);
  const url = `${opts.origin}/demandas/${demand.id}`;
  const generatedAt = format(now, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });

  // Demanda anônima: a API só entrega coordenada deslocada para o público; num documento formal
  // ela seria imprecisa e ainda poderia induzir a erro. O endereço informado basta para o protocolo.
  const locationRows = demand.isAnonymous
    ? `<tr><th>Coordenadas</th><td>Omitidas: o(a) autor(a) pediu anonimato.</td></tr>`
    : `<tr><th>Coordenadas</th><td>${esc(demand.lat.toFixed(6))}, ${esc(demand.lng.toFixed(6))}
        &nbsp;(<a href="https://www.openstreetmap.org/?mlat=${encodeURIComponent(String(demand.lat))}&amp;mlon=${encodeURIComponent(String(demand.lng))}#map=18/${encodeURIComponent(String(demand.lat))}/${encodeURIComponent(String(demand.lng))}">ver no mapa</a>)</td></tr>`;

  const timelineRows = timeline.length
    ? timeline
        .map(
          (e) => `<tr>
            <td class="nowrap">${esc(fmtDateTime(e.createdAt))}</td>
            <td><strong>${esc(timelineTitle(e))}</strong>${e.description ? `<br>${esc(e.description)}` : ""}${e.actorName ? `<br><span class="muted">${esc(e.actorName)}</span>` : ""}</td>
          </tr>`,
        )
        .join("")
    : `<tr><td colspan="2" class="muted">Sem eventos públicos registrados.</td></tr>`;

  const orders = demand.serviceOrders ?? [];
  const ordersBlock = orders.length
    ? `<h2>Ordens de serviço</h2>
       <table class="grid"><thead><tr><th>Ordem</th><th>Situação</th><th>Equipe</th><th>Previsão</th></tr></thead><tbody>
       ${orders
         .map(
           (o) => `<tr><td>${esc(o.title || `OS #${o.id}`)}</td><td>${esc(statusLabel(o.status))}</td>
           <td>${esc(o.team?.name ?? "—")}</td><td>${esc(fmtDate(o.estimatedCompletion))}</td></tr>`,
         )
         .join("")}
       </tbody></table>`
    : "";

  const responseBlock = demand.publicResponse
    ? `<h2>Resposta oficial já publicada</h2><p class="box">${esc(demand.publicResponse)}</p>`
    : "";

  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Dossiê de Cobrança - Demanda ${esc(demand.id)}</title>
<style>
  @page { size: A4; margin: 16mm; }
  * { box-sizing: border-box; }
  body { font: 13px/1.5 "Helvetica Neue", Arial, sans-serif; color: #111; margin: 0; padding: 24px; max-width: 820px; margin-inline: auto; }
  .toolbar { display: flex; gap: 8px; justify-content: flex-end; margin-bottom: 16px; }
  .toolbar button { font: inherit; padding: 8px 14px; border-radius: 6px; border: 1px solid #0f766e; background: #0f766e; color: #fff; cursor: pointer; }
  header { border-bottom: 3px solid #0f766e; padding-bottom: 10px; margin-bottom: 14px; }
  header .org { font-size: 11px; text-transform: uppercase; letter-spacing: .08em; color: #0f766e; font-weight: 700; }
  h1 { font-size: 22px; margin: 4px 0 2px; }
  .sub { color: #555; font-size: 12px; }
  h2 { font-size: 14px; margin: 18px 0 6px; padding-bottom: 3px; border-bottom: 1px solid #ccc; text-transform: uppercase; letter-spacing: .04em; }
  table { width: 100%; border-collapse: collapse; }
  table.kv th { width: 30%; text-align: left; vertical-align: top; padding: 4px 8px 4px 0; color: #444; font-weight: 600; }
  table.kv td { padding: 4px 0; vertical-align: top; }
  table.grid th, table.grid td { border: 1px solid #bbb; padding: 5px 8px; text-align: left; vertical-align: top; }
  table.grid th { background: #f0f0f0; }
  .nowrap { white-space: nowrap; }
  .muted { color: #666; font-size: 12px; }
  .box { border: 1px solid #bbb; border-radius: 4px; padding: 10px; white-space: pre-wrap; margin: 0; }
  .quorum { display: flex; gap: 14px; align-items: center; border: 2px solid #0f766e; border-radius: 6px; padding: 10px 14px; background: #f0fdfa; }
  .quorum .n { font-size: 34px; font-weight: 800; color: #0f766e; line-height: 1; }
  .sign { display: flex; gap: 24px; margin-top: 36px; }
  .sign div { flex: 1; border-top: 1px solid #111; padding-top: 4px; font-size: 11px; text-align: center; }
  footer { margin-top: 22px; font-size: 10.5px; color: #666; border-top: 1px solid #ccc; padding-top: 8px; }
  tr, .quorum, .box { break-inside: avoid; }
  @media print { .toolbar { display: none; } body { padding: 0; } }
</style>
</head>
<body>
  <div class="toolbar"><button type="button" id="dossier-print">Imprimir / Salvar como PDF</button></div>
  <header>
    <div class="org">Cidade Aberta · João Pessoa (PB)</div>
    <h1>Dossiê de Cobrança</h1>
    <div class="sub">Demanda Prioritária da Comunidade · Demanda nº ${esc(demand.id)} · Gerado em ${esc(generatedAt)}</div>
  </header>

  <h2>Identificação da demanda</h2>
  <table class="kv">
    <tr><th>Título</th><td><strong>${esc(demand.title)}</strong></td></tr>
    <tr><th>Situação atual</th><td>${esc(statusLabel(demand.status))}</td></tr>
    <tr><th>Categoria</th><td>${esc(demand.category?.name ?? "—")}</td></tr>
    <tr><th>Secretaria responsável</th><td>${esc(demand.department?.name ?? "Ainda não encaminhada")}</td></tr>
    ${demand.priority ? `<tr><th>Prioridade definida</th><td>${esc(PRIORITY_LABELS[demand.priority] ?? demand.priority)}</td></tr>` : ""}
    <tr><th>Registrada por</th><td>${esc(demand.authorName ?? "Cidadão(a)")}</td></tr>
    <tr><th>Data do registro</th><td>${esc(fmtDateTime(demand.createdAt))}</td></tr>
    <tr><th>Tempo em aberto</th><td><strong>${esc(days)} ${days === 1 ? "dia" : "dias"}</strong>${sla ? ` · prazo estimado de resposta para ${esc(sla.area)}: ${esc(sla.label)}` : ""}</td></tr>
  </table>

  <h2>Localização</h2>
  <table class="kv">
    <tr><th>Bairro</th><td>${esc(demand.neighborhood?.name ?? "—")}</td></tr>
    <tr><th>Endereço</th><td>${esc(demand.address)}</td></tr>
    ${locationRows}
  </table>

  <h2>Descrição</h2>
  <p class="box">${esc(demand.description)}</p>

  <h2>Apoio da comunidade</h2>
  <div class="quorum">
    <div class="n">${esc(demand.confirmationsCount)}</div>
    <div><strong>${demand.confirmationsCount === 1 ? "pessoa confirma" : "pessoas confirmam"} que o problema existe e pedem providências.</strong><br>
    <span class="muted">Meta de quórum comunitário: ${PRIORITY_QUORUM} apoios (atingida). Comentários na demanda: ${esc(demand.commentsCount)}.</span></div>
  </div>

  <h2>Linha do tempo</h2>
  <table class="grid"><thead><tr><th style="width:24%">Data</th><th>Evento</th></tr></thead><tbody>${timelineRows}</tbody></table>

  ${ordersBlock}
  ${responseBlock}

  <h2>Solicitação</h2>
  <p>Solicita-se manifestação formal do órgão competente sobre esta demanda, com indicação das providências adotadas
  e do prazo previsto para solução. Prazo de resposta a pedidos de informação: 20 dias, prorrogáveis por mais 10
  mediante justificativa (Lei nº 12.527/2011, art. 11).</p>

  <div class="sign"><div>Responsável pelo protocolo</div><div>Recebido por / Nº do protocolo</div><div>Data</div></div>

  <footer>
    Registro público desta demanda: <a href="${esc(url)}">${esc(url)}</a><br>
    Documento gerado automaticamente pela plataforma Cidade Aberta a partir dos dados públicos da demanda,
    em ${esc(generatedAt)}. Os números podem ter mudado depois dessa data.
  </footer>
</body>
</html>`;
}

/**
 * Abre o dossiê numa nova aba e chama a impressão. Devolve `false` se o navegador bloqueou o pop-up.
 */
export function openDossier(demand: DemandDetail, timeline: TimelineEvent[]): boolean {
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.open();
  w.document.write(buildDossierHtml(demand, timeline, { origin: window.location.origin }));
  w.document.close();
  w.document.getElementById("dossier-print")?.addEventListener("click", () => w.print());
  // Pequena espera para a aba terminar de montar o layout antes da caixa de impressão.
  window.setTimeout(() => {
    try {
      w.focus();
      w.print();
    } catch {
      /* o botão "Imprimir" da própria página continua disponível */
    }
  }, 400);
  return true;
}
