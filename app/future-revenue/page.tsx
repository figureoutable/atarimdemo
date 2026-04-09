"use client";

import { useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DataGuard } from "@/components/layout/DataGuard";
import { useData } from "@/context/DataContext";
import { useMonth } from "@/context/MonthContext";
import { currency, number, percent } from "@/lib/formatters";

type ScenarioKey = "base" | "bad" | "best";
type ScenarioInputs = {
  churnRate: number;
  marketingSpend: number;
  cac: number;
  ltv: number;
};

const DEFAULT_INPUTS: ScenarioInputs = {
  churnRate: 0.02,
  marketingSpend: 60000,
  cac: 1200,
  ltv: 5000,
};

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
  if (!label) return null;
  const [mon, yy] = label.split("-");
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

const compactPounds = (value: number): string => {
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `£${(value / 1_000_000).toFixed(1)}m`;
  if (abs >= 1_000) return `£${(value / 1_000).toFixed(0)}k`;
  return `£${Math.round(value)}`;
};

export default function FutureRevenuePage() {
  const { data } = useData();
  const { month, months: contextMonths } = useMonth();
  const [slot, setSlot] = useState<ScenarioKey>("base");
  const [draft, setDraft] = useState<ScenarioInputs>(DEFAULT_INPUTS);
  const [monthsForward, setMonthsForward] = useState(12);
  const [savedScenarios, setSavedScenarios] = useState<Record<ScenarioKey, ScenarioInputs | null>>({
    base: null,
    bad: null,
    best: null,
  });

  const months = contextMonths.length ? contextMonths : data?.detectedMonths?.length ? data.detectedMonths : [];
  const metricRow = (needle: string) =>
    data?.saasMetrics.find((r) => String(r.Metric ?? "").toLowerCase().includes(needle.toLowerCase()));
  const metricAt = (needle: string, month: string) => Number(metricRow(needle)?.[month] ?? 0);

  const currentMonth = months.includes(month) ? month : months[months.length - 1] ?? "";
  const currentMonthIndex = months.indexOf(currentMonth);
  const historicalMonths = currentMonthIndex >= 0 ? months.slice(0, currentMonthIndex + 1) : months;
  const historical = historicalMonths.map((monthKey) => ({
    month: monthKey,
    revenue: metricAt("closing mrr", monthKey),
    type: "Historical",
  }));
  const currentRevenue = metricAt("closing mrr", currentMonth) || historical.at(-1)?.revenue || 0;

  const lastHistoricalMonth = historicalMonths[historicalMonths.length - 1];
  const lastDate = parseMonthLabel(lastHistoricalMonth);
  const dynamicForecastMonths = Array.from({ length: Math.max(1, monthsForward) }).map((_, i) => {
    if (!lastDate) return `F+${i + 1}`;
    const date = new Date(lastDate.getFullYear(), lastDate.getMonth() + i + 1, 1);
    return formatMonthLabel(date);
  });

  const projected = (() => {
    let prev = historical.at(-1)?.revenue ?? 0;
    let prevClients = metricAt("total customers", currentMonth) || metricAt("total customers", historicalMonths.at(-1) ?? "") || 0;
    return dynamicForecastMonths.map((monthKey, index) => {
      const acquiredCustomers = draft.cac > 0 ? draft.marketingSpend / draft.cac : 0;
      const impliedArpu = draft.churnRate > 0 ? draft.ltv * draft.churnRate : 0;
      const acquiredRevenue = acquiredCustomers * impliedArpu;
      const next = Math.max(0, prev * (1 - draft.churnRate) + acquiredRevenue);
      const nextClients = Math.max(0, prevClients * (1 - draft.churnRate) + acquiredCustomers);
      prev = next;
      prevClients = nextClients;
      return { month: monthKey, monthIndex: index + 1, revenue: next, clients: nextClients, type: "Projected" };
    });
  })();

  const chartData = projected;
  const impliedArpu = draft.churnRate > 0 ? draft.ltv * draft.churnRate : 0;
  const ltvToCac = draft.cac > 0 ? draft.ltv / draft.cac : 0;
  if (!data) return null;

  const onInput = (key: keyof ScenarioInputs, value: number) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };
  const onCurrencyLikeInput = (key: "marketingSpend" | "cac" | "ltv", raw: string) => {
    const normalized = raw.replace(/,/g, "").trim();
    const parsed = Number(normalized);
    onInput(key, Number.isFinite(parsed) ? parsed : 0);
  };

  return (
    <DataGuard>
      <div className="space-y-4">
        <div className="atarim-card rounded-xl p-4">
          <h2 className="text-lg font-semibold">Scenario Planning</h2>
          <p className="mt-1 text-sm text-[var(--atarim-text-muted)]">
            Amend inputs, then save/load them as Base, Bad, or Best case. Choose how many months to forecast forward.
          </p>
          <div className="mt-4 grid gap-3 md:grid-cols-4">
            <label className="text-sm">
              Scenario slot
              <select
                value={slot}
                onChange={(e) => setSlot(e.target.value as ScenarioKey)}
                className="mt-1 w-full rounded-md border bg-white px-2 py-2 capitalize"
              >
                <option value="bad">Bad case</option>
                <option value="base">Base case</option>
                <option value="best">Best case</option>
              </select>
            </label>
            <label className="text-sm">
              Months forward
              <input
                type="number"
                min={1}
                max={60}
                value={monthsForward}
                onChange={(e) => setMonthsForward(Math.max(1, Math.min(60, Number(e.target.value || 12))))}
                className="mt-1 w-full rounded-md border bg-white px-2 py-2"
              />
            </label>
            <div className="col-span-2 flex items-end gap-2">
              <button
                type="button"
                className="rounded-md border bg-[var(--atarim-purple)] px-3 py-2 text-sm text-white"
                onClick={() => setSavedScenarios((prev) => ({ ...prev, [slot]: { ...draft } }))}
              >
                Save to {slot}
              </button>
              <button
                type="button"
                className="rounded-md border bg-white px-3 py-2 text-sm"
                onClick={() => {
                  const saved = savedScenarios[slot];
                  if (saved) setDraft(saved);
                }}
              >
                Load {slot}
              </button>
              <button
                type="button"
                className="rounded-md border bg-white px-3 py-2 text-sm"
                onClick={() => setSavedScenarios((prev) => ({ ...prev, [slot]: null }))}
              >
                Clear {slot}
              </button>
              <span className="text-xs text-[var(--atarim-text-muted)]">
                {savedScenarios[slot] ? `Saved ${slot} case` : `No ${slot} case saved yet`}
              </span>
            </div>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-4">
            <label className="text-sm">
              Marketing spend / month
              <input
                type="text"
                inputMode="numeric"
                value={number(draft.marketingSpend)}
                onChange={(e) => onCurrencyLikeInput("marketingSpend", e.target.value)}
                className="mt-1 w-full rounded-md border bg-white px-2 py-2"
              />
            </label>
            <label className="text-sm">
              Customer acquisition cost
              <input
                type="text"
                inputMode="numeric"
                value={number(draft.cac)}
                onChange={(e) => onCurrencyLikeInput("cac", e.target.value)}
                className="mt-1 w-full rounded-md border bg-white px-2 py-2"
              />
            </label>
            <label className="text-sm">
              Lifetime value
              <input
                type="text"
                inputMode="numeric"
                value={number(draft.ltv)}
                onChange={(e) => onCurrencyLikeInput("ltv", e.target.value)}
                className="mt-1 w-full rounded-md border bg-white px-2 py-2"
              />
            </label>
            <label className="text-sm">
              Churn / month
              <input
                type="number"
                step="0.001"
                value={draft.churnRate}
                onChange={(e) => onInput("churnRate", Number(e.target.value))}
                className="mt-1 w-full rounded-md border bg-white px-2 py-2"
              />
            </label>
          </div>
          <div className="mt-3 grid gap-2 text-xs text-[var(--atarim-text-muted)] md:grid-cols-4">
            <p>
              <strong>Marketing spend / month:</strong> planned monthly acquisition budget.
            </p>
            <p>
              <strong>CAC:</strong> customer acquisition cost used with marketing spend to estimate customers acquired.
            </p>
            <p>
              <strong>LTV:</strong> assumed customer lifetime value per acquired customer.
            </p>
            <p>
              <strong>Churn / month:</strong> percentage of revenue expected to be lost each month from cancellations/contraction.
            </p>
          </div>
        </div>

        <div className="atarim-card rounded-xl p-4">
          <h3 className="mb-3 text-sm font-semibold">Historical + Projected Revenue</h3>
          <div className="mb-4 grid gap-3 md:grid-cols-3">
            <div className="rounded-lg border bg-white p-3">
              <p className="text-xs text-[var(--atarim-text-muted)]">Current Revenue (starting base)</p>
              <p className="text-2xl font-semibold">{currency(currentRevenue)}</p>
            </div>
            <div className="rounded-lg border bg-white p-3">
              <p className="text-xs text-[var(--atarim-text-muted)]">Forecast Horizon</p>
              <p className="text-2xl font-semibold">{number(monthsForward)} months</p>
            </div>
            <div className="rounded-lg border bg-white p-3">
              <p className="text-xs text-[var(--atarim-text-muted)]">Starting Month</p>
              <p className="text-2xl font-semibold">{currentMonth || "-"}</p>
            </div>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: 20, bottom: 8 }}>
                <CartesianGrid strokeDasharray="4 4" stroke="rgba(0,0,0,0.08)" />
                <XAxis
                  dataKey="monthIndex"
                  tickFormatter={(value) => `F+${value}`}
                  label={{ value: "Months forward", position: "insideBottom", dy: 12 }}
                />
                <YAxis
                  width={72}
                  tickFormatter={(v) => compactPounds(Number(v))}
                  label={{ value: "Revenue (£)", angle: -90, position: "insideLeft", dx: -4 }}
                />
                <YAxis
                  yAxisId="clients"
                  orientation="right"
                  width={64}
                  tickFormatter={(v) => number(Number(v))}
                  label={{ value: "Clients", angle: 90, position: "insideRight", dx: 6 }}
                />
                <Tooltip
                  contentStyle={{ background: "#ffffff", border: "1px solid #6D5DF3", color: "#1f2937" }}
                  labelFormatter={(value) => `Month F+${value}`}
                  formatter={(value, name) => (name === "clients" ? number(Number(value ?? 0)) : currency(Number(value ?? 0)))}
                />
                <Line type="monotone" dataKey="revenue" stroke="#6D5DF3" strokeWidth={3} dot={false} />
                <Line yAxisId="clients" type="monotone" dataKey="clients" stroke="#10B981" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="atarim-card rounded-xl p-4">
          <h3 className="mb-3 text-sm font-semibold">Projection Summary</h3>
          <div className="grid gap-3 md:grid-cols-5">
            <div>
              <p className="text-xs text-[var(--atarim-text-muted)]">Ending projected MRR</p>
              <p className="text-2xl font-semibold">{currency(projected.at(-1)?.revenue ?? 0)}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--atarim-text-muted)]">Projected ARR</p>
              <p className="text-2xl font-semibold">{currency((projected.at(-1)?.revenue ?? 0) * 12)}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--atarim-text-muted)]">Ending projected clients</p>
              <p className="text-2xl font-semibold">{number(projected.at(-1)?.clients ?? 0)}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--atarim-text-muted)]">Churn input</p>
              <p className="text-2xl font-semibold">{percent(draft.churnRate * 100)}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--atarim-text-muted)]">LTV:CAC Ratio</p>
              <p className="text-2xl font-semibold">{ltvToCac.toFixed(2)}x</p>
            </div>
          </div>
        </div>
      </div>
    </DataGuard>
  );
}
