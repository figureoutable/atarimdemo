"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ExcelUploader } from "@/components/layout/ExcelUploader";
import { useData } from "@/context/DataContext";

export default function UploadPage() {
  const { data, isReady } = useData();
  const router = useRouter();

  useEffect(() => {
    if (isReady && data) router.replace("/overview");
  }, [data, isReady, router]);

  if (!isReady) return null;
  return <ExcelUploader />;
}
