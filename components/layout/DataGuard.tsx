"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useData } from "@/context/DataContext";

export function DataGuard({ children }: { children: React.ReactNode }) {
  const { data, isReady } = useData();
  const router = useRouter();

  useEffect(() => {
    if (isReady && !data) router.replace("/upload");
  }, [data, isReady, router]);

  if (!data) return null;
  return <>{children}</>;
}
