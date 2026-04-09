import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { currency } from "@/lib/formatters";

export function MetricCard({
  label,
  value,
  delta,
  subBadge,
}: {
  label: string;
  value: number;
  delta?: number;
  subBadge?: string;
}) {
  const positive = (delta ?? 0) >= 0;
  return (
    <div className="atarim-card rounded-xl p-4">
      <p className="text-xs text-[var(--atarim-text-muted)]">{label}</p>
      <p className="mt-2 text-3xl font-semibold">{currency(value)}</p>
      <div className="mt-3 flex items-center gap-2">
        {delta !== undefined && (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs ${
              positive ? "bg-[rgba(97,162,41,0.2)] text-[var(--atarim-green)]" : "bg-[rgba(233,69,96,0.2)] text-[var(--atarim-red)]"
            }`}
          >
            {positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {Math.abs(delta).toFixed(1)}%
          </span>
        )}
        {subBadge ? <span className="rounded-full bg-[rgba(255,152,0,0.2)] px-2 py-1 text-xs text-[var(--atarim-amber)]">{subBadge}</span> : null}
      </div>
    </div>
  );
}
