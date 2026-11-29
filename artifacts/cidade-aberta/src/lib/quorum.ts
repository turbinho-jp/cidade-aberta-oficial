/** Quórum comunitário: com este número de apoios a demanda vira "Demanda Prioritária da Comunidade". */
export const PRIORITY_QUORUM = 20;

/** Status em que a demanda já teve desfecho: não faz sentido gerar dossiê de cobrança. */
export const QUORUM_DOSSIER_BLOCKED_STATUSES: readonly string[] = ["completed", "rejected", "closed"];

export interface QuorumProgress {
  count: number;
  target: number;
  /** 0 a 100, inteiro (arredonda para baixo, então 100 só quando a meta foi atingida). */
  percent: number;
  reached: boolean;
  remaining: number;
}

export function getQuorumProgress(confirmationsCount: number, target: number = PRIORITY_QUORUM): QuorumProgress {
  const count = Math.max(0, Math.trunc(Number.isFinite(confirmationsCount) ? confirmationsCount : 0));
  const reached = count >= target;
  return {
    count,
    target,
    percent: reached ? 100 : Math.floor((count / target) * 100),
    reached,
    remaining: Math.max(0, target - count),
  };
}
