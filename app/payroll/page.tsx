"use client";

import { useState } from "react";
import { DataGuard } from "@/components/layout/DataGuard";
import { useData } from "@/context/DataContext";
import { currency } from "@/lib/formatters";
import { MONTHS } from "@/types/atarim";

export default function PayrollPage() {
  const { data } = useData();
  const [tab, setTab] = useState<"uk" | "overseas">("uk");
  if (!data) return null;

  const rows = tab === "uk" ? data.payroll.ukEmployees : data.payroll.overseasContractors;
  return (
    <DataGuard>
      <div className="space-y-4">
        <div className="flex gap-2">
          <button className={`rounded-md px-3 py-2 text-sm ${tab === "uk" ? "bg-[var(--atarim-purple)]" : "atarim-card"}`} onClick={() => setTab("uk")}>
            UK Employees
          </button>
          <button
            className={`rounded-md px-3 py-2 text-sm ${tab === "overseas" ? "bg-[var(--atarim-purple)]" : "atarim-card"}`}
            onClick={() => setTab("overseas")}
          >
            Overseas Contractors
          </button>
        </div>
        <div className="atarim-card overflow-x-auto rounded-xl">
          <table className="min-w-full text-sm">
            <thead>
              <tr>
                <th className="p-3 text-left">Name</th>
                <th className="p-3 text-left">Role</th>
                <th className="p-3 text-right">Monthly Rate</th>
                {MONTHS.map((m) => (
                  <th key={m} className="p-3 text-right">
                    {m}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.name} className="hover:bg-[rgba(109,93,243,0.08)]">
                  <td className="p-3">{row.name}</td>
                  <td className="p-3">{row.role}</td>
                  <td className="p-3 text-right">{currency(row.monthlyRate)}</td>
                  {MONTHS.map((m) => (
                    <td key={m} className="p-3 text-right">
                      {currency(Number(row.monthly[m] ?? 0))}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DataGuard>
  );
}
