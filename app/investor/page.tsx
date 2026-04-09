"use client";

import { FileText, FolderOpen, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { DataGuard } from "@/components/layout/DataGuard";
import { useData } from "@/context/DataContext";

type UploadedDoc = {
  id: string;
  name: string;
  size: number;
  uploadedAt: string;
};

const STORAGE_KEY = "investor_portal_docs";

export default function InvestorPage() {
  const { data } = useData();
  const [docs, setDocs] = useState<UploadedDoc[]>([]);
  const [isDragActive, setIsDragActive] = useState(false);

  useEffect(() => {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    try {
      setDocs(JSON.parse(raw) as UploadedDoc[]);
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const saveDocs = (next: UploadedDoc[]) => {
    setDocs(next);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const addFiles = (files: FileList | null) => {
    if (!files?.length) return;
    const incoming: UploadedDoc[] = Array.from(files).map((file) => ({
      id: crypto.randomUUID(),
      name: file.name,
      size: file.size,
      uploadedAt: new Date().toISOString(),
    }));
    saveDocs([...incoming, ...docs]);
  };
  if (!data) return null;

  return (
    <DataGuard>
      <div className="space-y-4">
        <div className="atarim-card rounded-xl border-t-4 border-t-transparent p-4" style={{ borderImage: "linear-gradient(312deg,#9C27B0,#FF9800) 1" }}>
          <div className="flex justify-between text-xs uppercase tracking-wider text-[var(--atarim-text-muted)]">
            <span>Pre-Series A · Investor Data Room · Confidential</span>
            <span>Prepared by Figures &amp; Finance Ltd</span>
          </div>
        </div>

        <div className="atarim-card rounded-xl p-4">
          <div className="mb-3 flex items-center gap-2">
            <FolderOpen className="h-4 w-4 text-[var(--atarim-purple)]" />
            <h3 className="text-sm font-semibold">Investor Portal Files</h3>
          </div>
          <p className="mb-4 text-sm text-[var(--atarim-text-muted)]">
            Drag and drop files below to keep your data room docs in one place. This page is intentionally document-first (no charts).
          </p>

          <label
            className={`flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-6 text-center ${
              isDragActive ? "border-[var(--atarim-purple)] bg-[rgba(109,93,243,0.08)]" : "border-[var(--atarim-border)]"
            }`}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragActive(true);
            }}
            onDragLeave={() => setIsDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragActive(false);
              addFiles(e.dataTransfer.files);
            }}
          >
            <Upload className="mb-2 h-6 w-6 text-[var(--atarim-purple)]" />
            <p className="text-sm font-medium">Drop files here, or click to choose</p>
            <p className="mt-1 text-xs text-[var(--atarim-text-muted)]">Supports pitch deck, financial model, legal docs, and diligence files.</p>
            <input type="file" multiple className="hidden" onChange={(e) => addFiles(e.target.files)} />
          </label>
        </div>

        <div className="atarim-card rounded-xl p-4">
          <h4 className="mb-3 text-sm font-semibold">Google Drive Link (optional)</h4>
          <input
            type="url"
            placeholder="Paste Google Drive folder URL here"
            className="w-full rounded-md border bg-white px-3 py-2 text-sm"
          />
        </div>

        <div className="atarim-card rounded-xl p-4">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="text-sm font-semibold">Uploaded Documents</h4>
            <button
              type="button"
              className="rounded-md border px-3 py-1 text-xs"
              onClick={() => saveDocs([])}
            >
              Clear all
            </button>
          </div>
          {docs.length === 0 ? (
            <p className="text-sm text-[var(--atarim-text-muted)]">No files uploaded yet.</p>
          ) : (
            <div className="space-y-2">
              {docs.map((doc) => (
                <div key={doc.id} className="flex items-center justify-between rounded-md border p-2 text-sm">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-[var(--atarim-purple)]" />
                    <span>{doc.name}</span>
                  </div>
                  <span className="text-xs text-[var(--atarim-text-muted)]">{(doc.size / 1024).toFixed(1)} KB</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DataGuard>
  );
}
