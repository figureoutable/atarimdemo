"use client";

import { useMemo, useState } from "react";
import { number as formatNumber } from "@/lib/formatters";

export function RunwayCalc({ startingCash, defaultBurn }: { startingCash: number; defaultBurn: number }) {
  const [burn, setBurn] = useState(defaultBurn || 1);
  const months = useMemo(() => (burn > 0 ? startingCash / burn : 0), [burn, startingCash]);
  return (
    <div className="atarim-card rounded-xl p-4">
      <h3 className="text-sm text-[var(--atarim-text-muted)]">Runway Calculator</h3>
      <p className="mt-2 text-xs text-[var(--atarim-text-muted)]">Assumed monthly burn</p>
      <input
        value={formatNumber(burn)}
        type="text"
        inputMode="numeric"
        onChange={(e) => {
          const parsed = Number(e.target.value.replace(/,/g, "").trim());
          setBurn(Number.isFinite(parsed) ? parsed : 0);
        }}
        className="mt-3 w-full rounded-md border bg-white px-3 py-2 focus:border-[var(--atarim-purple)] focus:outline-none"
      />
      <p className="mt-3 text-sm">At current burn: {months.toFixed(1)} months runway</p>
    </div>
  );
}
