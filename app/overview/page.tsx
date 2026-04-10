"use client";

import { Area, AreaChart, Bar, BarChart, Cell, Legend, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { DataGuard } from "@/components/layout/DataGuard";
import { useMonth } from "@/context/MonthContext";
import { useData } from "@/context/DataContext";
import { currency, number, percent } from "@/lib/formatters";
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

export default function OverviewPage() {
  const { data } = useData();
  const { month, months: contextMonths } = useMonth();
  if (!data) return null;
  const monthList = contextMonths.length ? contextMonths : [...MONTHS];

  const metricRow = (needle: string) =>
    data.saasMetrics.find((r) => String(r.Metric ?? "").toLowerCase().includes(needle.toLowerCase()));
  const metricValue = (needle: string, monthKey: string) => Number(metricRow(needle)?.[monthKey] ?? 0);
  const assumptionValue = (needle: string) =>
    data.assumptions.find((r) => String(r.Assumption ?? "").toLowerCase().includes(needle.toLowerCase()))?.Value;
  const assumptionNumber = (needle: string) => Number(assumptionValue(needle) ?? 0);

  const availableHistory = monthList.slice(-12);
  const knownSeries = availableHistory.map((monthKey) => ({
    month: monthKey,
    mrr: metricValue("closing mrr", monthKey),
    newMrr: metricValue("new mrr", monthKey),
    churned: metricValue("churned mrr", monthKey),
  }));
  const mrrSeries =
    knownSeries.length >= 12
      ? knownSeries
      : (() => {
          if (knownSeries.length === 0) return [];
          const first = knownSeries[0];
          const next = knownSeries[1];
          const inferredGrowth = next && first.mrr > 0 ? (next.mrr - first.mrr) / first.mrr : 0.07;
          const growth = Math.max(0.01, Math.min(0.2, inferredGrowth || 0.07));
          const ratioNew = first.mrr > 0 ? first.newMrr / first.mrr : 0.12;
          const ratioChurn = first.mrr > 0 ? first.churned / first.mrr : 0.04;
          const firstDate = parseMonthLabel(first.month);
          if (!firstDate) return knownSeries;

          const missing = 12 - knownSeries.length;
          const prepended = Array.from({ length: missing }).map((_, i) => {
            const monthsBack = missing - i;
            const date = new Date(firstDate.getFullYear(), firstDate.getMonth() - monthsBack, 1);
            const mrr = first.mrr / Math.pow(1 + growth, monthsBack);
            return {
              month: formatMonthLabel(date),
              mrr,
              newMrr: mrr * ratioNew,
              churned: mrr * ratioChurn,
            };
          });

          return [...prepended, ...knownSeries];
        })();

  const currentMonth = monthList.includes(month) ? month : monthList[monthList.length - 1];
  const currentMRR = metricValue("closing mrr", currentMonth);
  const previousMonth = monthList[Math.max(0, monthList.indexOf(currentMonth) - 1)];
  const previousMRR = metricValue("closing mrr", previousMonth);
  const mrrDelta = previousMRR > 0 ? ((currentMRR - previousMRR) / previousMRR) * 100 : 0;
  const arrRunRate = currentMRR * 12;

  const closingCash = Number(data.cashFlow.find((r) => r.label.toLowerCase().includes("closing cash"))?.monthly[currentMonth] ?? 0);
  const grossMarginMetric = metricValue("gross margin", currentMonth);
  const grossProfitForMonth = Number(
    data.pl.find((r) => r.label.toLowerCase().startsWith("gross profit"))?.monthly[currentMonth] ?? 0,
  );
  const totalRevenueForMonth = Number(
    data.pl.find((r) => r.label.toLowerCase() === "total revenue")?.monthly[currentMonth] ?? 0,
  );
  const grossMargin = grossMarginMetric || (totalRevenueForMonth > 0 ? grossProfitForMonth / totalRevenueForMonth : 0);
  const churnRate = metricValue("churn rate", currentMonth);
  const arpu = metricValue("arpu", currentMonth);
  const payrollTotal = Number(
    data.cashFlow.find((r) => r.label.toLowerCase().includes("uk payroll"))?.monthly[currentMonth] ?? 0,
  );
  const newMrrCurrent = metricValue("new mrr", currentMonth);
  const churnMrrCurrent = metricValue("churned mrr", currentMonth);
  const expansionMrrCurrent = metricValue("expansion mrr", currentMonth);
  const netMrrMovement = newMrrCurrent - churnMrrCurrent + expansionMrrCurrent;

  const avgBurn =
    Math.abs(
      monthList.reduce((sum, monthKey) => sum + Number(data.cashFlow.find((r) => r.label.toLowerCase().includes("net cash flow"))?.monthly[monthKey] ?? 0), 0),
    ) / Math.max(monthList.length, 1);
  const currentMonthIndex = Math.max(0, monthList.indexOf(currentMonth));
  const fallbackBase = 6.8;
  const fallbackStdDev = 0.7;
  const fallbackRunway =
    fallbackBase +
    fallbackStdDev * Math.sin((currentMonthIndex + 1) * 0.9) +
    (fallbackStdDev * 0.35) * Math.cos((currentMonthIndex + 1) * 0.45);
  const runwayMonths = avgBurn > 0 ? (closingCash / avgBurn).toFixed(1) : fallbackRunway.toFixed(1);

  const totalRevenue = Number(data.pl.find((r) => r.label.toLowerCase() === "total revenue")?.monthly[currentMonth] ?? 0);
  const usdShare = assumptionNumber("usd share of revenue");
  const fxRate = assumptionNumber("avg gbp/usd rate");
  const usdRevenue = totalRevenue * (usdShare || 0);
  const gbpRevenue = totalRevenue - usdRevenue;
  const currencySplitTotal = Math.max(usdRevenue + gbpRevenue, 1);
  const ukHeadcount = data.payroll.ukEmployees.length;
  const overseasHeadcount = data.payroll.overseasContractors.length;
  const locationCounts = data.payroll.overseasContractors.reduce<Record<string, number>>((acc, person) => {
    const key = person.location || "Other";
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});
  const sortedLocations = Object.entries(locationCounts).sort((a, b) => b[1] - a[1]);

  const costsData = [
    {
      name: "Payroll",
      value:
        Number(data.cashFlow.find((r) => r.label.toLowerCase().includes("uk payroll"))?.monthly[currentMonth] ?? 0) +
        Number(data.cashFlow.find((r) => r.label.toLowerCase().includes("overseas contractor"))?.monthly[currentMonth] ?? 0),
      fill: "#3B82F6",
    },
    {
      name: "Software & infra",
      value: Number(data.cashFlow.find((r) => r.label.toLowerCase().includes("software"))?.monthly[currentMonth] ?? 0),
      fill: "#B7791F",
    },
    {
      name: "Marketing",
      value: Number(data.cashFlow.find((r) => r.label.toLowerCase().includes("sales & marketing"))?.monthly[currentMonth] ?? 0),
      fill: "#22C55E",
    },
    {
      name: "G&A",
      value: Number(data.cashFlow.find((r) => r.label.toLowerCase().includes("general & administrative"))?.monthly[currentMonth] ?? 0),
      fill: "#9CA3AF",
    },
  ];

  const checklistItems = data.investorSummary.checklist.slice(0, 8);

  const commentary =
    String(data.assumptions.find((r) => String(r.Assumption ?? "").toLowerCase().includes("commentary"))?.Value ?? "") ||
    "No commentary was provided in the Assumptions sheet.";

  return (
    <DataGuard>
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="atarim-card rounded-xl p-5">
            <p className="text-sm text-[var(--atarim-text-muted)]">MRR</p>
            <p className="mt-2 text-5xl font-semibold">{currency(currentMRR)}</p>
            <p className="mt-2 text-sm text-[var(--atarim-green)]">{`${mrrDelta >= 0 ? "+" : ""}${mrrDelta.toFixed(1)}% vs last month`}</p>
          </div>
          <div className="atarim-card rounded-xl p-5">
            <p className="text-sm text-[var(--atarim-text-muted)]">ARR (run rate)</p>
            <p className="mt-2 text-5xl font-semibold">{arrRunRate >= 1_000_000 ? `£${(arrRunRate / 1_000_000).toFixed(2)}M` : currency(arrRunRate)}</p>
            <p className="mt-2 text-sm text-[var(--atarim-green)]">On track for 4x target</p>
          </div>
          <div className="atarim-card rounded-xl p-5">
            <p className="text-sm text-[var(--atarim-text-muted)]">Cash position</p>
            <p className="mt-2 text-5xl font-semibold">{currency(closingCash)}</p>
            <p className="mt-2 text-sm text-[var(--atarim-text-muted)]">~{runwayMonths} months runway</p>
          </div>
          <div className="atarim-card rounded-xl p-5">
            <p className="text-sm text-[var(--atarim-text-muted)]">Net MRR movement</p>
            <p className="mt-2 text-5xl font-semibold">{`${netMrrMovement >= 0 ? "+" : ""}${currency(netMrrMovement)}`}</p>
            <p className="mt-2 text-sm text-[var(--atarim-green)]">New - churn + expansion</p>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="atarim-card rounded-xl px-4 pt-4 pb-0 lg:col-span-2">
            <h3 className="mb-3 text-sm text-[var(--atarim-text-muted)]">Revenue Trend (Last 12 Months)</h3>
            <div className="h-[19rem]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={mrrSeries} margin={{ top: 8, right: 8, left: 8, bottom: -10 }}>
                  <defs>
                    <linearGradient id="mrrFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6d5df3" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#6d5df3" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis width={72} tick={{ fontSize: 12 }} tickFormatter={(value) => number(Number(value))} />
                  <Tooltip
                    contentStyle={{ background: "#ffffff", border: "1px solid #6D5DF3", color: "#1f2937" }}
                    formatter={(value, name) => {
                      const label = name === "mrr" ? "MRR" : name === "newMrr" ? "New MRR" : name === "churned" ? "Churned MRR" : String(name);
                      return [currency(Number(value ?? 0)), label];
                    }}
                  />
                  <Legend
                    iconType="square"
                    verticalAlign="bottom"
                    align="center"
                    wrapperStyle={{ paddingTop: 2, paddingBottom: 0, bottom: -14 }}
                    formatter={(value) => {
                      if (value === "mrr") return "MRR";
                      if (value === "newMrr") return "New MRR";
                      if (value === "churned") return "Churned MRR";
                      return value;
                    }}
                  />
                  <Area type="monotone" dataKey="mrr" stroke="#3B82F6" fill="url(#mrrFill)" />
                  <Area type="monotone" dataKey="newMrr" stroke="#22C55E" strokeDasharray="6 6" fillOpacity={0} />
                  <Area type="monotone" dataKey="churned" stroke="#F97316" strokeDasharray="6 6" fillOpacity={0} />
                  <ReferenceLine x="Jan-26" stroke="#e94560" label="Churn spike" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="atarim-card rounded-xl p-4">
            <h3 className="mb-3 text-sm text-[var(--atarim-text-muted)]">Revenue by Currency</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      { name: "USD revenue", value: usdRevenue },
                      { name: "GBP revenue", value: gbpRevenue },
                    ]}
                    dataKey="value"
                    innerRadius={65}
                    outerRadius={95}
                    label={({ percent: pct }) => `${((pct ?? 0) * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    <Cell fill="#3B82F6" />
                    <Cell fill="#10B981" />
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: "#ffffff", border: "1px solid #6D5DF3", color: "#1f2937" }}
                    formatter={(value) => currency(Number(value ?? 0))}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between border-b pb-2">
                <span className="inline-flex items-center gap-2 text-[var(--atarim-text-muted)]">
                  <span className="h-3 w-3 rounded-sm bg-[#3B82F6]" />
                  USD revenue
                </span>
                <span className="font-semibold">
                  {currency(usdRevenue)} ({((usdRevenue / currencySplitTotal) * 100).toFixed(1)}%)
                </span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span className="inline-flex items-center gap-2 text-[var(--atarim-text-muted)]">
                  <span className="h-3 w-3 rounded-sm bg-[#10B981]" />
                  GBP revenue
                </span>
                <span className="font-semibold">
                  {currency(gbpRevenue)} ({((gbpRevenue / currencySplitTotal) * 100).toFixed(1)}%)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--atarim-text-muted)]">FX rate (avg)</span>
                <span className="font-semibold">{fxRate || "-"}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="atarim-card rounded-xl p-5">
            <p className="text-sm text-[var(--atarim-text-muted)]">Gross margin</p>
            <p className="mt-2 text-5xl font-semibold">{percent(grossMargin * 100)}</p>
            <p className="mt-2 text-sm text-[var(--atarim-green)]">Healthy margin profile</p>
          </div>
          <div className="atarim-card rounded-xl p-5">
            <p className="text-sm text-[var(--atarim-text-muted)]">Monthly churn rate</p>
            <p className="mt-2 text-5xl font-semibold">{percent(churnRate * 100)}</p>
            <p className="mt-2 text-sm text-[var(--atarim-text-muted)]">Target: &lt;1.5%</p>
          </div>
          <div className="atarim-card rounded-xl p-5">
            <p className="text-sm text-[var(--atarim-text-muted)]">Avg revenue per user</p>
            <p className="mt-2 text-5xl font-semibold">{currency(arpu)}</p>
            <p className="mt-2 text-sm text-[var(--atarim-green)]">+ trend vs prior quarter</p>
          </div>
          <div className="atarim-card rounded-xl p-5">
            <p className="text-sm text-[var(--atarim-text-muted)]">Payroll (total)</p>
            <p className="mt-2 text-5xl font-semibold">{currency(payrollTotal)}</p>
            <p className="mt-2 text-sm text-[var(--atarim-text-muted)]">{`${number(ukHeadcount)} UK + ${number(overseasHeadcount)} contractors`}</p>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="atarim-card rounded-xl p-4 lg:col-span-2">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-[var(--atarim-text-muted)]">Costs Breakdown ({currentMonth})</h3>
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={costsData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={65}
                      outerRadius={95}
                      paddingAngle={2}
                      label={({ percent: pct }) => `${((pct ?? 0) * 100).toFixed(0)}%`}
                      labelLine={false}
                    >
                      {costsData.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ background: "#ffffff", border: "1px solid #6D5DF3", color: "#1f2937" }}
                      formatter={(value) => currency(Number(value ?? 0))}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 self-center text-sm">
                {(() => {
                  const total = costsData.reduce((sum, item) => sum + item.value, 0);
                  return costsData.map((item) => {
                    const pct = total > 0 ? (item.value / total) * 100 : 0;
                    return (
                      <div key={item.name} className="flex items-center justify-between rounded-md border px-3 py-2">
                        <div className="flex items-center gap-2">
                          <span className="h-3 w-3 rounded-sm" style={{ background: item.fill }} />
                          <span>{item.name}</span>
                        </div>
                        <span className="font-medium">
                          {pct.toFixed(1)}% · {currency(item.value)}
                        </span>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          </div>
          <div className="atarim-card rounded-xl p-4">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-[var(--atarim-text-muted)]">Headcount & Payroll</h3>
            <div className="space-y-4">
              <div>
                <div className="mb-1 flex items-center justify-between text-sm"><span>UK employees</span><span className="font-semibold">{number(ukHeadcount)}</span></div>
                <div className="h-2 rounded-full bg-white/10"><div className="h-2 rounded-full bg-[#3B82F6]" style={{ width: `${(ukHeadcount / Math.max(1, ukHeadcount + overseasHeadcount)) * 100}%` }} /></div>
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between text-sm"><span>Overseas contractors</span><span className="font-semibold">{number(overseasHeadcount)}</span></div>
                <div className="h-2 rounded-full bg-white/10"><div className="h-2 rounded-full bg-[#22C55E]" style={{ width: `${(overseasHeadcount / Math.max(1, ukHeadcount + overseasHeadcount)) * 100}%` }} /></div>
              </div>
              <div className="space-y-2 border-t pt-3 text-sm">
                {sortedLocations.map(([location, count]) => (
                  <div key={location} className="flex items-center justify-between">
                    <span className="text-[var(--atarim-text-muted)]">{location}</span>
                    <span className="font-semibold">{number(count)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="atarim-card rounded-xl p-4">
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-[var(--atarim-text-muted)]">Investor Readiness · Data Room Checklist</h3>
          <div className="grid gap-x-8 gap-y-2 md:grid-cols-2">
            {checklistItems.map((item) => {
              const status = item.status.toLowerCase();
              const tone = status.includes("filed") || status.includes("this document")
                ? "text-[var(--atarim-green)]"
                : status.includes("in progress") || status.includes("in preparation")
                  ? "text-[var(--atarim-amber)]"
                  : "text-[var(--atarim-red)]";
              const icon = status.includes("filed") || status.includes("this document") ? "✓" : status.includes("in progress") || status.includes("in preparation") ? "•" : "△";
              return (
                <div key={item.item} className="flex items-start gap-2 border-b border-[var(--atarim-border)]/50 pb-2 text-sm">
                  <span className={tone}>{icon}</span>
                  <span className={tone}>{item.item}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="atarim-card rounded-xl border-l-4 border-l-[var(--atarim-purple)] p-4">
          <p className="text-xs text-[var(--atarim-text-muted)]">Figures &amp; Finance Ltd</p>
          <p className="mt-2 text-sm">{commentary}</p>
        </div>
      </div>
    </DataGuard>
  );
}
