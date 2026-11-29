/**
 * Radar de Abandono ("Relógio Público"): há quantos dias uma demanda não resolvida está aberta.
 * A contagem parte de `createdAt` e só vale para demandas ainda sem desfecho.
 */

/** Status em que o relógio corre (demanda ainda não resolvida/encerrada). */
export const ABANDONMENT_STATUSES: readonly string[] = ["open", "under_review", "in_progress"];

/** Acima disto (estritamente) o badge fica amarelo. */
export const ABANDONMENT_WARNING_DAYS = 15;
/** Acima disto (estritamente) o badge fica vermelho e pulsante. */
export const ABANDONMENT_CRITICAL_DAYS = 30;

export type AbandonmentLevel = "normal" | "warning" | "critical";

export interface Abandonment {
  days: number;
  level: AbandonmentLevel;
  label: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Dias inteiros decorridos desde `createdAt` (nunca negativo; data inválida vira 0). */
export function daysOpen(createdAt: string | Date, now: number = Date.now()): number {
  const created = new Date(createdAt).getTime();
  if (!Number.isFinite(created)) return 0;
  return Math.max(0, Math.floor((now - created) / DAY_MS));
}

export function abandonmentLevel(days: number): AbandonmentLevel {
  if (days > ABANDONMENT_CRITICAL_DAYS) return "critical";
  if (days > ABANDONMENT_WARNING_DAYS) return "warning";
  return "normal";
}

export function abandonmentLabel(days: number): string {
  if (days <= 0) return "Aberta hoje";
  return days === 1 ? "Aberta há 1 dia" : `Aberta há ${days} dias`;
}

/**
 * Dados do badge, ou `null` quando não se aplica: status fora de {open, under_review, in_progress}
 * ou demanda ainda pendente de moderação (ainda não é pública, o relógio não é cobrável).
 */
export function getAbandonment(
  d: { status: string; createdAt: string; isApproved?: boolean },
  now: number = Date.now(),
): Abandonment | null {
  if (!ABANDONMENT_STATUSES.includes(d.status)) return null;
  if (d.isApproved === false) return null;
  const days = daysOpen(d.createdAt, now);
  return { days, level: abandonmentLevel(days), label: abandonmentLabel(days) };
}
