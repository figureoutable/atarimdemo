"use client";

import { useState } from "react";
import { Area, AreaChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DataGuard } from "@/components/layout/DataGuard";
import { RunwayCalc } from "@/components/ui/RunwayCalc";
import { useData } from "@/context/DataContext";
import { currency, number } from "@/lib/formatters";
import { MONTHS } from "@/types/atarim";

export default function CashFlowPage() {
  const { data } = useData();
  const [minimumSafeBalance, setMinimumSafeBalance] = useState(50000);
  if (!data) return null;
  const months = data.detectedMonths?.length ? data.detectedMonths : [...MONTHS];

  const chartData = months.map((month) => ({
    month,
    closingCash: Number(data.cashFlow.find((r) => r.label.toLowerCase().includes("closing cash"))?.monthly[month] ?? 0),
  }));

  return (
    <DataGuard>
      <div className="space-y-4">
        <div className="atarim-card rounded-xl p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold">Closing Cash Trend</h3>
            <label className="text-sm text-[var(--atarim-text-muted)]">
              Minimum safe balance
              <input
                type="number"
                value={minimumSafeBalance}
                onChange={(e) => setMinimumSafeBalance(Number(e.target.value || 0))}
                className="ml-2 w-36 rounded-md border bg-white px-2 py-1 text-sm"
              />
            </label>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: 20, bottom: 8 }}>
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis width={72} tick={{ fontSize: 12 }} tickFormatter={(value) => number(Number(value))} />
                <Tooltip
                  contentStyle={{ background: "#ffffff", border: "1px solid #6D5DF3", color: "#1f2937" }}
                  formatter={(value) => currency(Number(value ?? 0))}
                />
                <Area dataKey="closingCash" stroke="#ff9800" fill="rgba(255,152,0,0.3)" />
                <ReferenceLine y={minimumSafeBalance} stroke="#e94560" strokeDasharray="6 6" label="Minimum safe balance" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <RunwayCalc startingCash={chartData.at(-1)?.closingCash ?? 0} defaultBurn={25000} />
          <div className="atarim-card rounded-xl p-4 lg:col-span-2">
            <h3 className="mb-3 text-sm text-[var(--atarim-text-muted)]">Cash Flow Table</h3>
            <table className="min-w-full text-sm">
              <thead>
                <tr>
                  <th className="p-2 text-left">Label</th>
                  {months.map((m) => (
                    <th key={m} className="p-2 text-right">
                      {m}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.cashFlow
                  .filter((row) => {
                    const lower = row.label.toLowerCase();
                    const isNotesRow =
                      lower === "notes" || /^\d+\./.test(lower);
                    const isAllZero = months.every((m) => Number(row.monthly[m] ?? 0) === 0);
                    return !(isNotesRow && isAllZero);
                  })
                  .map((row) => {
                  const lower = row.label.toLowerCase();
                  const isKeyLine =
                    lower.includes("total cash receipts") ||
                    lower.includes("total cash payments") ||
                    lower.includes("net operating cash flow") ||
                    lower.includes("closing cash balance") ||
                    lower.includes("net movement in period");
                  const isTotalLike = isKeyLine || lower.startsWith("total ");

                  return (
                    <tr
                      key={row.label}
                      className={`hover:bg-[rgba(109,93,243,0.08)] ${isKeyLine ? "border-y border-[var(--atarim-border)]" : ""}`}
                    >
                      <td className={`p-2 ${isTotalLike ? "font-semibold" : ""}`}>{row.label}</td>
                      {months.map((m) => {
                        const value = Number(row.monthly[m] ?? 0);
                        return (
                          <td key={m} className={`p-2 text-right ${isTotalLike ? "font-semibold" : ""} ${value < 0 ? "text-[var(--atarim-red)]" : ""}`}>
                            {currency(value)}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DataGuard>
  );
}
