"use client";

import { Bar, BarChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DataGuard } from "@/components/layout/DataGuard";
import { useData } from "@/context/DataContext";
import { useMonth } from "@/context/MonthContext";
import { currency, number, percent } from "@/lib/formatters";
import { MONTHS } from "@/types/atarim";

export default function SaaSMetricsPage() {
  const { data } = useData();
  const { month, months: contextMonths } = useMonth();
  if (!data) return null;
  const monthList = contextMonths.length ? contextMonths : [...MONTHS];

  const metricRow = (needle: string) =>
    data.saasMetrics.find((r) => String(r.Metric ?? "").toLowerCase().includes(needle.toLowerCase()));
  const metricValue = (needle: string, monthKey: string) => Number(metricRow(needle)?.[monthKey] ?? 0);

  const series = monthList.map((monthKey) => {
    return {
      month: monthKey,
      opening: metricValue("opening mrr", monthKey),
      new: metricValue("new mrr", monthKey),
      expansion: metricValue("expansion mrr", monthKey),
      churn: metricValue("churned mrr", monthKey),
      contraction: metricValue("contraction mrr", monthKey),
      closing: metricValue("closing mrr", monthKey),
      growth: metricValue("mrr growth", monthKey),
      nrr: metricValue("net revenue retention", monthKey),
      churnRate: metricValue("monthly churn rate", monthKey),
      customers: metricValue("total customers", monthKey),
      newCustomers: metricValue("new customers added", monthKey),
      churnedCustomers: metricValue("customers churned", monthKey),
      arpu: metricValue("arpu", monthKey),
      ltv: metricValue("customer ltv", monthKey),
      cac: metricValue("acquisition cost", monthKey),
      ratio: metricValue("ltv : cac ratio", monthKey),
    };
  });

  const selected = series.find((s) => s.month === month) ?? series.at(-1);
  if (!selected) return null;

  return (
    <DataGuard>
      <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="atarim-card rounded-xl p-4">
            <p className="text-xs text-[var(--atarim-text-muted)]">Closing MRR ({selected.month})</p>
            <p className="mt-2 text-3xl font-semibold">{currency(selected.closing)}</p>
          </div>
          <div className="atarim-card rounded-xl p-4">
            <p className="text-xs text-[var(--atarim-text-muted)]">MRR Growth</p>
            <p className="mt-2 text-3xl font-semibold">{percent(selected.growth * 100)}</p>
          </div>
          <div className="atarim-card rounded-xl p-4">
            <p className="text-xs text-[var(--atarim-text-muted)]">NRR</p>
            <p className="mt-2 text-3xl font-semibold">{percent(selected.nrr * 100)}</p>
          </div>
          <div className="atarim-card rounded-xl p-4">
            <p className="text-xs text-[var(--atarim-text-muted)]">LTV:CAC</p>
            <p className="mt-2 flex items-center gap-2 text-3xl font-semibold">
              {selected.ratio.toFixed(1)}x
              {selected.ratio < 3 ? (
                <span className="rounded-full bg-[rgba(255,152,0,0.2)] px-2 py-1 text-xs text-[var(--atarim-amber)]">Below 3x</span>
              ) : null}
            </p>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="atarim-card rounded-xl p-4">
            <h3 className="mb-3 text-sm text-[var(--atarim-text-muted)]">MRR Waterfall</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series} margin={{ top: 8, right: 12, left: 20, bottom: 8 }}>
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis width={72} tick={{ fontSize: 12 }} tickFormatter={(value) => number(Number(value))} />
                  <Tooltip
                    contentStyle={{ background: "#ffffff", border: "1px solid #6D5DF3", color: "#1f2937" }}
                    formatter={(value) => number(Number(value ?? 0))}
                  />
                  <Bar dataKey="new" fill="#6d5df3" />
                  <Bar dataKey="expansion" fill="#8522F5" />
                  <Bar dataKey="churn" fill="#e94560" />
                  <Bar dataKey="contraction" fill="#ff9800" />
                  <Bar dataKey="closing" fill="#61A229" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="atarim-card rounded-xl p-4">
            <h3 className="mb-3 text-sm text-[var(--atarim-text-muted)]">Customer Metrics</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={series} margin={{ top: 8, right: 12, left: 20, bottom: 8 }}>
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis width={72} tick={{ fontSize: 12 }} tickFormatter={(value) => number(Number(value))} />
                  <Tooltip
                    contentStyle={{ background: "#ffffff", border: "1px solid #6D5DF3", color: "#1f2937" }}
                    formatter={(value) => number(Number(value ?? 0))}
                  />
                  <Line dataKey="customers" stroke="#ff9800" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="atarim-card rounded-xl p-4">
            <h3 className="mb-3 text-sm text-[var(--atarim-text-muted)]">Growth & Retention</h3>
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-[var(--atarim-text-muted)]">
                  <th className="p-2 text-left">Month</th>
                  <th className="p-2 text-right">Growth %</th>
                  <th className="p-2 text-right">Churn %</th>
                  <th className="p-2 text-right">NRR %</th>
                </tr>
              </thead>
              <tbody>
                {series.map((row) => (
                  <tr key={row.month} className="hover:bg-[rgba(109,93,243,0.08)]">
                    <td className="p-2">{row.month}</td>
                    <td className="p-2 text-right">{percent(row.growth * 100)}</td>
                    <td className="p-2 text-right">{percent(row.churnRate * 100)}</td>
                    <td className="p-2 text-right">{percent(row.nrr * 100)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="atarim-card rounded-xl p-4">
            <h3 className="mb-3 text-sm text-[var(--atarim-text-muted)]">Customer & Unit Economics</h3>
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-[var(--atarim-text-muted)]">
                  <th className="p-2 text-left">Metric</th>
                  <th className="p-2 text-right">{selected.month}</th>
                </tr>
              </thead>
              <tbody>
                <tr><td className="p-2">Total Customers</td><td className="p-2 text-right">{number(selected.customers)}</td></tr>
                <tr><td className="p-2">New Customers</td><td className="p-2 text-right">{number(selected.newCustomers)}</td></tr>
                <tr><td className="p-2">Churned Customers</td><td className="p-2 text-right">{number(selected.churnedCustomers)}</td></tr>
                <tr><td className="p-2">ARPU</td><td className="p-2 text-right">{currency(selected.arpu)}</td></tr>
                <tr><td className="p-2">LTV</td><td className="p-2 text-right">{currency(selected.ltv)}</td></tr>
                <tr><td className="p-2">CAC</td><td className="p-2 text-right">{currency(selected.cac)}</td></tr>
                <tr><td className="p-2">LTV:CAC</td><td className="p-2 text-right">{selected.ratio.toFixed(1)}x</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DataGuard>
  );
}
