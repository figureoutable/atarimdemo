"use client";

import { Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useData } from "@/context/DataContext";
import { parseAtarimWorkbook } from "@/lib/excelParser";

export function ExcelUploader() {
  const [isDrag, setIsDrag] = useState(false);
  const { setData } = useData();
  const router = useRouter();

  const handleFile = async (file: File) => {
    const buffer = await file.arrayBuffer();
    const parsed = parseAtarimWorkbook(buffer);
    setData(parsed);
    router.push("/overview");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f2f4f9] p-6">
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setIsDrag(true);
        }}
        onDragLeave={() => setIsDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDrag(false);
          if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
        }}
        className={`flex h-[60vh] w-full max-w-4xl cursor-pointer flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed ${
          isDrag ? "border-[var(--atarim-purple)] bg-[rgba(109,93,243,0.08)]" : "border-[var(--atarim-violet)]"
        }`}
      >
        <Upload className="h-10 w-10 text-[var(--atarim-purple)]" />
        <div className="text-3xl font-semibold text-[var(--atarim-purple)]">Atarim</div>
        <p className="text-center text-lg text-[var(--atarim-text-primary)]">
          Drop your Atarim financial model here to load the dashboard
        </p>
        <input
          type="file"
          accept=".xlsx,.xls"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.[0]) handleFile(e.target.files[0]);
          }}
        />
      </label>
    </div>
  );
}
