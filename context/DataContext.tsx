"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { DEFAULT_DATA } from "@/lib/defaultData";
import { AtarimDataModel } from "@/types/atarim";

interface DataContextShape {
  data: AtarimDataModel | null;
  setData: (data: AtarimDataModel | null) => void;
  resetData: () => void;
  isReady: boolean;
}

const DataContext = createContext<DataContextShape | undefined>(undefined);
const STORAGE_KEY = "atarim_financial_data_v3";

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [data, setDataState] = useState<AtarimDataModel | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const bootstrap = async () => {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        try {
          setDataState(JSON.parse(raw) as AtarimDataModel);
          setIsReady(true);
          return;
        } catch {
          window.localStorage.removeItem(STORAGE_KEY);
        }
      }

      // Auto-load default local dataset so users can skip manual upload.
      try {
        const response = await fetch("/api/default-data");
        const payload = (await response.json()) as { ok: boolean; data?: AtarimDataModel };
        if (payload.ok && payload.data) {
          setDataState(payload.data);
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload.data));
        } else {
          setDataState(DEFAULT_DATA);
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_DATA));
        }
      } catch {
        // On hosted environments where local XLSX path is unavailable, use bundled demo dataset.
        setDataState(DEFAULT_DATA);
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_DATA));
      } finally {
        setIsReady(true);
      }
    };

    void bootstrap();
  }, []);

  const setData = (next: AtarimDataModel | null) => {
    setDataState(next);
    if (next) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    else window.localStorage.removeItem(STORAGE_KEY);
  };

  const value = useMemo(
    () => ({
      data,
      setData,
      resetData: () => setData(null),
      isReady,
    }),
    [data, isReady],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export const useData = () => {
  const context = useContext(DataContext);
  if (!context) throw new Error("useData must be used inside DataProvider");
  return context;
};
