"use client";

import { Sparkles } from "lucide-react";
import { usePathname } from "next/navigation";
import { MonthSelector } from "@/components/layout/MonthSelector";

const TITLES: Record<string, string> = {
  "/overview": "Overview",
  "/pl": "P&L",
  "/saas-metrics": "SaaS Metrics",
  "/cash-flow": "Cash Flow",
  "/investor": "Investor Portal",
  "/future-revenue": "Revenue Forecaster",
  "/settings": "Settings",
};

export function Navbar() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--atarim-border)] bg-white/95 px-6 backdrop-blur">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 text-[var(--atarim-purple)]">
          <Sparkles className="h-4 w-4" />
          <span className="text-lg font-semibold">Atarim</span>
        </div>
        <h1 className="text-sm text-[var(--atarim-text-muted)]">{TITLES[pathname] ?? "Dashboard"}</h1>
      </div>
      <div className="flex items-center gap-3">
        <span className="rounded-full border border-[var(--atarim-purple)]/50 px-3 py-1 text-xs text-[var(--atarim-text-muted)]">
          Prepared by Figures &amp; Finance Ltd
        </span>
        <MonthSelector />
      </div>
    </header>
  );
}
