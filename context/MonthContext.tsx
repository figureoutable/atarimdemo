"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useData } from "@/context/DataContext";
import { MONTHS, MonthKey } from "@/types/atarim";

interface MonthContextShape {
  month: MonthKey;
  setMonth: (month: MonthKey) => void;
  months: readonly MonthKey[];
}

const MonthContext = createContext<MonthContextShape | undefined>(undefined);

export function MonthProvider({ children }: { children: React.ReactNode }) {
  const { data } = useData();
  const [months, setMonths] = useState<MonthKey[]>([...MONTHS]);
  const [month, setMonth] = useState<MonthKey>(MONTHS[MONTHS.length - 1]);

  useEffect(() => {
    if (data?.detectedMonths?.length) {
      setMonths(data.detectedMonths);
      setMonth((current) => (data.detectedMonths.includes(current) ? current : data.detectedMonths[data.detectedMonths.length - 1]));
    }
  }, [data?.detectedMonths]);

  const value = useMemo(() => ({ month, setMonth, months }), [month, months]);
  return <MonthContext.Provider value={value}>{children}</MonthContext.Provider>;
}

export const useMonth = () => {
  const context = useContext(MonthContext);
  if (!context) throw new Error("useMonth must be used inside MonthProvider");
  return context;
};
