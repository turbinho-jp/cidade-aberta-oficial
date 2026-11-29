/**
 * Blindagem de GPS em demandas anônimas.
 *
 * Quem pede anonimato costuma denunciar problemas na própria rua; a coordenada exata do ponto
 * (muitas vezes a calçada da casa) entregaria quem fez a denúncia. Por isso, nas respostas
 * PÚBLICAS da API, o `lat`/`lng` de demandas com `is_anonymous = true` é deslocado em ~120 m.
 * Só a equipe da prefeitura (admin, secretário, moderador) recebe a coordenada real.
 *
 * Por que o deslocamento é determinístico (e não aleatório a cada requisição): com ruído novo a
 * cada chamada, bastaria consultar a API algumas vezes e tirar a média para recuperar o ponto.
 * Aqui o mesmo id de demanda sempre produz o mesmo deslocamento.
 *
 * Por que ele depende de um segredo do servidor: se o deslocamento fosse função só do id, qualquer
 * pessoa poderia recalculá-lo e desfazê-lo. Ele sai de um HMAC com `LOCATION_PRIVACY_SECRET`
 * (ou, na falta dela, `SESSION_SECRET`). Trocar o segredo muda os pontos exibidos, sem perda de dados.
 *
 * A distância varia entre 80 e 160 m (média 120 m) e a direção é qualquer uma. Com distância fixa,
 * o ponto real estaria numa circunferência conhecida em volta do ponto exibido; variando, ele fica
 * numa coroa, bem mais difícil de varrer.
 *
 * IMPORTANTE: isto protege só as COORDENADAS. O campo `address` (texto digitado pelo autor) não é
 * alterado por aqui.
 */
import { createHmac } from "crypto";
import { getSessionSecret, isStaff } from "./auth";
import { SERVICE_AREA } from "./geo";

export const ANON_OFFSET_MIN_METERS = 80;
export const ANON_OFFSET_MAX_METERS = 160;

const METERS_PER_DEGREE_LAT = 111_320;

/** Quem enxerga a coordenada real de uma demanda anônima: equipe da prefeitura. */
export function canSeeExactLocation(viewer: { role: string } | null | undefined): boolean {
  return !!viewer && isStaff(viewer.role);
}

function getSecret(): string {
  const dedicated = process.env["LOCATION_PRIVACY_SECRET"];
  return dedicated && dedicated.trim().length >= 16 ? dedicated : getSessionSecret();
}

const round6 = (n: number) => Math.round(n * 1e6) / 1e6;
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** Desloca (lat, lng) de forma determinística para a demanda `demandId`. Função pura (segredo explícito). */
export function offsetCoordinates(
  demandId: number,
  lat: number,
  lng: number,
  secret: string,
): { lat: number; lng: number } {
  const digest = createHmac("sha256", secret).update(`anon-location:v1:${demandId}`).digest();
  const bearing = (digest.readUInt32BE(0) / 0x1_0000_0000) * 2 * Math.PI;
  const distance =
    ANON_OFFSET_MIN_METERS +
    (digest.readUInt32BE(4) / 0x1_0000_0000) * (ANON_OFFSET_MAX_METERS - ANON_OFFSET_MIN_METERS);

  const dLat = (distance * Math.cos(bearing)) / METERS_PER_DEGREE_LAT;
  const dLng = (distance * Math.sin(bearing)) / (METERS_PER_DEGREE_LAT * Math.cos((lat * Math.PI) / 180));

  // Não deixa o ponto deslocado cair fora da área de atendimento (o mapa esconde o que está fora).
  return {
    lat: round6(clamp(lat + dLat, SERVICE_AREA.south, SERVICE_AREA.north)),
    lng: round6(clamp(lng + dLng, SERVICE_AREA.west, SERVICE_AREA.east)),
  };
}

/**
 * Coordenadas que `viewer` pode ver para a demanda `d`.
 * Demanda não anônima ou visitante da equipe: valor real. Demanda anônima para o público: deslocado.
 */
export function publicCoordinates(
  d: { id: number; lat: number; lng: number; isAnonymous?: boolean | null },
  viewer: { role: string } | null | undefined,
): { lat: number; lng: number } {
  if (!d.isAnonymous || canSeeExactLocation(viewer)) return { lat: d.lat, lng: d.lng };
  return offsetCoordinates(d.id, d.lat, d.lng, getSecret());
}
