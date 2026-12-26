"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, FileSpreadsheet, FileText, Loader2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { runBatchUploadWorkflow } from "@/lib/reccheck/upload-client";
import { cn } from "@/lib/utils";
import { ERR_BILLING_INACTIVE, type BatchSourceType } from "@/types/domain";

const MAX_BYTES = 20 * 1024 * 1024;

interface BatchUploadDropzoneProps {
  clientId: string;
  readOnly?: boolean;
  onQuotaExceeded?: (message: string) => void;
  onBillingRestricted?: (message: string) => void;
}

export function BatchUploadDropzone({
  clientId,
  readOnly = false,
  onQuotaExceeded,
  onBillingRestricted,
}: BatchUploadDropzoneProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [stage, setStage] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; isQuota: boolean } | null>(null);

  const detectedSourceType: BatchSourceType | null = selectedFile
    ? selectedFile.name.toLowerCase().endsWith(".pdf")
      ? "pdf_statement"
      : selectedFile.name.toLowerCase().endsWith(".csv") ? "uncat_csv" : null
    : null;

  function applyFile(file: File | undefined) {
    setError(null);
    if (!file || readOnly) return;
    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".pdf") && !lower.endsWith(".csv")) {
      setSelectedFile(null);
      setError({ message: "Unsupported file type. Upload a .pdf statement or .csv export.", isQuota: false });
      return;
    }
    if (file.size === 0 || file.size > MAX_BYTES) {
      setSelectedFile(null);
      setError({ message: "File must be non-empty and under 20 MB.", isQuota: false });
      return;
    }
    setSelectedFile(file);
    setTitle(file.name.replace(/\.(pdf|csv)$/i, "").replace(/[_-]+/g, " ").trim());
  }

  async function handleUpload() {
    if (!selectedFile || !detectedSourceType || readOnly) return;
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 2) {
      setError({ message: "Enter a batch title (at least 2 characters).", isQuota: false });
      return;
    }
    setError(null);
    const outcome = await runBatchUploadWorkflow({
      clientId,
      file: selectedFile,
      title: trimmedTitle,
      sourceType: detectedSourceType,
      onStage: setStage,
    });
    setStage(null);
    if (!outcome.ok) {
      setError({ message: outcome.message, isQuota: outcome.isQuota });
      if (outcome.isQuota && onQuotaExceeded) return onQuotaExceeded(outcome.message);
      if (outcome.code === ERR_BILLING_INACTIVE && onBillingRestricted) {
        return onBillingRestricted(outcome.message);
      }
      toast.error(outcome.message);
      return;
    }
    toast.success(
      outcome.batch.discrepancy_cents === 0
        ? `Batch "${outcome.batch.title}" imported and balanced.`
        : `Batch "${outcome.batch.title}" imported with math exception — review highlighted rows.`,
    );
    setSelectedFile(null);
    setTitle("");
    router.refresh();
    router.push(`/dashboard/batches/${outcome.batch.id}`);
  }

  const busy = stage !== null;
  const disabled = busy || readOnly;

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (!disabled && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => { e.preventDefault(); if (!disabled) setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); if (!disabled) applyFile(e.dataTransfer.files[0]); }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-4 py-7 text-center transition-colors",
          dragging ? "border-emerald-500 bg-emerald-50/70" : "border-slate-300 bg-slate-50/70 hover:border-slate-400 hover:bg-slate-50",
          disabled && "pointer-events-none opacity-60",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.csv,application/pdf,text/csv"
          disabled={disabled}
          className="sr-only"
          onChange={(e) => { applyFile(e.target.files?.[0]); e.target.value = ""; }}
        />
        {selectedFile ? (
          <div className="flex items-center gap-2 text-sm font-medium text-slate-900">
            {detectedSourceType === "pdf_statement"
              ? <FileText className="h-5 w-5 text-emerald-600" />
              : <FileSpreadsheet className="h-5 w-5 text-emerald-600" />}
            <span className="max-w-xs truncate">{selectedFile.name}</span>
            <span className="text-xs font-normal text-slate-500">({(selectedFile.size / 1024).toFixed(1)} KB)</span>
          </div>
        ) : (
          <>
            <UploadCloud className="mb-2 h-6 w-6 text-slate-500" />
            <p className="text-sm font-medium text-slate-900">
              {readOnly ? "Uploads paused while billing is restricted" : "Drop a PDF statement or QBO/Xero CSV here"}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Bank/credit card .pdf (RecCheck Math Gate) or uncategorized .csv (UncatFlow) · Max 20 MB
            </p>
          </>
        )}
      </div>
      {selectedFile && !readOnly && (
        <div className="flex flex-col gap-3 rounded-md border border-slate-200 bg-white p-3 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-1">
            <Label htmlFor="batch-title" className="text-xs">Batch Title</Label>
            <Input id="batch-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Chase Checking — Jan 2026" disabled={busy} />
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => setSelectedFile(null)}>Clear</Button>
            <Button type="button" size="sm" disabled={busy} onClick={handleUpload}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {detectedSourceType === "pdf_statement" ? "Extract & Validate PDF" : "Import CSV Rows"}
            </Button>
          </div>
        </div>
      )}
      {busy && (
        <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-600" />
          <span>{stage}</span>
        </div>
      )}
      {error && (
        <div
          role="alert"
          className={cn(
            "flex items-start gap-2 rounded-md border px-3 py-2.5 text-xs",
            error.isQuota ? "border-amber-300 bg-amber-50 text-amber-900" : "border-red-200 bg-red-50 text-red-800",
          )}
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">{error.isQuota ? "PDF Page Quota Exceeded" : "Upload Error"}</p>
            <p className="mt-0.5">{error.message}</p>
          </div>
        </div>
      )}
    </div>
  );
}
