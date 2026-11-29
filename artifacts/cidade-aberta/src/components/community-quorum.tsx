import { FileDown, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getQuorumProgress, QUORUM_DOSSIER_BLOCKED_STATUSES } from "@/lib/quorum";

interface CommunityQuorumProps {
  confirmationsCount: number;
  status: string;
  onGenerateDossier: () => void;
  className?: string;
}

/**
 * Barra de progresso de apoios. Ao bater a meta, a demanda ganha o selo "Demanda Prioritária da
 * Comunidade" e, se ainda não teve desfecho, libera o dossiê de cobrança.
 */
export function CommunityQuorum({ confirmationsCount, status, onGenerateDossier, className }: CommunityQuorumProps) {
  const q = getQuorumProgress(confirmationsCount);
  const canGenerate = q.reached && !QUORUM_DOSSIER_BLOCKED_STATUSES.includes(status);

  return (
    <div className={cn("text-left space-y-2", className)}>
      <div className="flex items-center justify-between gap-2 text-xs font-semibold">
        <span className="flex items-center gap-1.5 text-muted-foreground uppercase tracking-wider">
          <Users className="w-3.5 h-3.5" aria-hidden="true" />
          Quórum comunitário
        </span>
        <span className={q.reached ? "text-emerald-700 dark:text-emerald-400" : "text-foreground"}>
          {q.count}/{q.target} apoios
        </span>
      </div>

      <div
        role="progressbar"
        aria-label="Apoios para virar Demanda Prioritária da Comunidade"
        aria-valuemin={0}
        aria-valuemax={q.target}
        aria-valuenow={Math.min(q.count, q.target)}
        className="h-2.5 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn("h-full rounded-full transition-all duration-500", q.reached ? "bg-emerald-500" : "bg-primary")}
          style={{ width: `${q.percent}%` }}
        />
      </div>

      {q.reached ? (
        <p className="rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-900 dark:border-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-100">
          Demanda Prioritária da Comunidade
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">
          {q.remaining === 1 ? "Falta 1 apoio" : `Faltam ${q.remaining} apoios`} para virar{" "}
          <strong>Demanda Prioritária da Comunidade</strong>.
        </p>
      )}

      {canGenerate && (
        <Button type="button" variant="outline" className="w-full font-semibold" onClick={onGenerateDossier}>
          <FileDown className="w-4 h-4 mr-2" />
          Gerar Dossiê de Cobrança (PDF/Impressão)
        </Button>
      )}
    </div>
  );
}
