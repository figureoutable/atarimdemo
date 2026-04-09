"use client";

import { DataGuard } from "@/components/layout/DataGuard";
import { useData } from "@/context/DataContext";
import { currency, percent } from "@/lib/formatters";
import { MONTHS } from "@/types/atarim";

export default function PLPage() {
  const { data } = useData();
  if (!data) return null;
  const months = data.detectedMonths?.length ? data.detectedMonths : [...MONTHS];
  const formatCell = (value: number, isPercentRow: boolean) => {
    if (!isPercentRow) return currency(value);
    const normalized = Math.abs(value) <= 1 ? value * 100 : value;
    return percent(normalized);
  };
  return (
    <DataGuard>
      <div className="atarim-card overflow-x-auto rounded-xl">
        <table className="min-w-full text-sm">
          <thead className="sticky top-0 z-10 bg-[#eef1fa] shadow-[inset_0_-1px_0_0_var(--atarim-border)]">
            <tr>
              <th className="p-3 text-left text-xs font-semibold uppercase tracking-wide text-[#1f2a44]">Label</th>
              {months.map((m) => (
                <th key={m} className="p-3 text-right text-xs font-semibold uppercase tracking-wide text-[#1f2a44]">
                  {m}
                </th>
              ))}
              <th className="bg-[rgba(109,93,243,0.15)] p-3 text-right text-xs font-semibold uppercase tracking-wide text-[#1f2a44]">6M Total</th>
            </tr>
          </thead>
          <tbody>
            {data.pl.map((row) => {
              const isPercentRow = !!row.isMargin || row.label.includes("%");
              const totalRaw = months.reduce((acc, m) => acc + Number(row.monthly[m] ?? 0), 0);
              const total = isPercentRow ? totalRaw / Math.max(months.length, 1) : totalRaw;
              return (
                <tr key={`${row.section}-${row.label}`} className="hover:bg-[rgba(109,93,243,0.08)]">
                  <td className={`p-3 ${row.isSubtotal ? "font-semibold" : ""}`}>{row.label}</td>
                  {months.map((m) => {
                    const value = Number(row.monthly[m] ?? 0);
                    return (
                      <td key={m} className={`p-3 text-right ${value < 0 ? "text-[var(--atarim-red)]" : ""}`}>
                        {formatCell(value, isPercentRow)}
                      </td>
                    );
                  })}
                  <td className="bg-[rgba(109,93,243,0.08)] p-3 text-right font-semibold">{formatCell(total, isPercentRow)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </DataGuard>
  );
}
