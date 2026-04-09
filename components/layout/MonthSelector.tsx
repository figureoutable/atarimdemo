"use client";

import { useMonth } from "@/context/MonthContext";

export function MonthSelector() {
  const { month, months, setMonth } = useMonth();
  return (
    <select
      className="rounded-md border bg-white px-3 py-2 text-sm outline-none focus:border-[var(--atarim-purple)]"
      value={month}
      onChange={(e) => setMonth(e.target.value as (typeof months)[number])}
    >
      {months.map((m) => (
        <option key={m} value={m}>
          {m}
        </option>
      ))}
    </select>
  );
}
