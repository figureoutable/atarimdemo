"use client";

import { useState } from "react";
import { Area, AreaChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DataGuard } from "@/components/layout/DataGuard";
import { RunwayCalc } from "@/components/ui/RunwayCalc";
import { useData } from "@/context/DataContext";
import { currency, number } from "@/lib/formatters";
import { MONTHS } from "@/types/atarim";

const MONTH_TO_INDEX: Record<string, number> = {
  Jan: 0,
  Feb: 1,
  Mar: 2,
  Apr: 3,
  May: 4,
  Jun: 5,
  Jul: 6,
  Aug: 7,
  Sep: 8,
  Oct: 9,
  Nov: 10,
  Dec: 11,
};

const parseMonthLabel = (label: string): Date | null => {
  const [mon, yy] = String(label).split("-");
  const monthIndex = MONTH_TO_INDEX[mon];
  const year = Number(yy);
  if (monthIndex === undefined || !Number.isFinite(year)) return null;
  return new Date(2000 + year, monthIndex, 1);
};

const formatMonthLabel = (date: Date): string => {
  const mon = date.toLocaleString("en-GB", { month: "short" });
  const year = String(date.getFullYear()).slice(-2);
  return `${mon}-${year}`;
};

export default function CashFlowPage() {
  const { data } = useData();
  const [minimumSafeBalance, setMinimumSafeBalance] = useState(50000);
  if (!data) return null;
  const months = data.detectedMonths?.length ? data.detectedMonths : [...MONTHS];

  const knownChartData = months.map((month) => ({
    month,
    closingCash: Number(data.cashFlow.find((r) => r.label.toLowerCase().includes("closing cash"))?.monthly[month] ?? 0),
  }));
  const chartData =
    knownChartData.length >= 12
      ? knownChartData.slice(-12)
      : (() => {
          if (knownChartData.length === 0) return [];
          const first = knownChartData[0];
          const second = knownChartData[1];
          const step = second ? second.closingCash - first.closingCash : 2500;
          const firstDate = parseMonthLabel(first.month);
          if (!firstDate) return knownChartData;
          const missing = 12 - knownChartData.length;
          const prepended = Array.from({ length: missing }).map((_, i) => {
            const monthsBack = missing - i;
            const date = new Date(firstDate.getFullYear(), firstDate.getMonth() - monthsBack, 1);
            return {
              month: formatMonthLabel(date),
              closingCash: Math.max(0, first.closingCash - step * monthsBack),
            };
          });
          return [...prepended, ...knownChartData];
        })();

  return (
    <DataGuard>
      <div className="space-y-4">
        <div className="atarim-card rounded-xl p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold">Closing Cash Trend</h3>
            <label className="text-sm text-[var(--atarim-text-muted)]">
              Minimum safe balance
              <input
                type="text"
                inputMode="numeric"
                value={number(minimumSafeBalance)}
                onChange={(e) => {
                  const parsed = Number(e.target.value.replace(/,/g, "").trim());
                  setMinimumSafeBalance(Number.isFinite(parsed) ? parsed : 0);
                }}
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
