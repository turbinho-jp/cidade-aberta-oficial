import { AlertTriangle, Clock } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { getAbandonment, type AbandonmentLevel } from "@/lib/abandonment";

const STYLES: Record<AbandonmentLevel, string> = {
  normal: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700",
  warning: "bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-900/40 dark:text-amber-100 dark:border-amber-700",
  // abandon-pulse: anel pulsante definido em index.css (desligado com prefers-reduced-motion).
  critical: "bg-red-600 text-white border-red-700 abandon-pulse",
};

interface AbandonmentBadgeProps {
  demand: { status: string; createdAt: string; isApproved?: boolean };
  className?: string;
}

/** "Aberta há N dias": cinza até 15 dias, amarelo acima de 15, vermelho pulsante acima de 30. */
export function AbandonmentBadge({ demand, className }: AbandonmentBadgeProps) {
  const info = getAbandonment(demand);
  if (!info) return null;
  const Icon = info.level === "critical" ? AlertTriangle : Clock;
  const registered = format(new Date(demand.createdAt), "dd/MM/yyyy", { locale: ptBR });
  return (
    <span
      title={`Registrada em ${registered}`}
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold leading-none whitespace-nowrap",
        STYLES[info.level],
        className,
      )}
    >
      <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
      {info.label}
    </span>
  );
}
