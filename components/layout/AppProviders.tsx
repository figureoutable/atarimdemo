"use client";

import { DataProvider } from "@/context/DataContext";
import { MonthProvider } from "@/context/MonthContext";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <DataProvider>
      <MonthProvider>{children}</MonthProvider>
    </DataProvider>
  );
}
