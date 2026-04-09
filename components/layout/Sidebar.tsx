"use client";

import { motion } from "framer-motion";
import { ArrowLeftRight, BarChart3, LayoutDashboard, Settings, Star, TrendingUp } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useData } from "@/context/DataContext";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/overview", label: "Overview", icon: LayoutDashboard },
  { href: "/pl", label: "P&L", icon: TrendingUp },
  { href: "/saas-metrics", label: "SaaS Metrics", icon: BarChart3 },
  { href: "/cash-flow", label: "Cash Flow", icon: ArrowLeftRight },
  { href: "/investor", label: "Investor Portal", icon: Star },
  { href: "/future-revenue", label: "Revenue Forecaster", icon: TrendingUp },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { resetData } = useData();
  return (
    <aside className="relative hidden w-60 shrink-0 border-r border-[var(--atarim-border)] bg-[#f7f8fd] md:block">
      <nav className="space-y-1 p-3">
        {nav.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm text-[var(--atarim-text-muted)] transition hover:bg-[rgba(109,93,243,0.08)]",
                pathname === item.href && "bg-[var(--atarim-purple)] text-white",
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="absolute inset-x-0 bottom-0 p-3">
        <motion.div
          className="absolute inset-0 rounded-t-2xl"
          animate={{ backgroundPosition: ["0% 0%", "100% 100%"] }}
          transition={{ duration: 16, repeat: Infinity, repeatType: "mirror" }}
          style={{
            opacity: 0.15,
            background:
              "radial-gradient(circle at 30% 20%, var(--atarim-purple), transparent 65%), radial-gradient(circle at 80% 80%, var(--atarim-violet), transparent 70%)",
          }}
        />
        <button
          type="button"
          className="relative z-10 w-full rounded-md border px-3 py-2 text-xs hover:bg-[rgba(109,93,243,0.12)]"
          onClick={() => {
            resetData();
            router.push("/upload");
          }}
        >
          Reset data
        </button>
      </div>
    </aside>
  );
}
