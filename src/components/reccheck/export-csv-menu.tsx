"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ChevronDown, Download, Loader2, Lock } from "lucide-react";
import { toast } from "sonner";
import { markBatchCompletedAction } from "@/actions/review-status";
import { Button } from "@/components/ui/button";
import { EXPORT_FORMAT_OPTIONS, type ExportFormat } from "@/lib/export/csv-generator";
import { downloadBatchCsv } from "@/lib/export/download-csv";
import { ERR_BILLING_INACTIVE, type StatementBatch } from "@/types/domain";

interface ExportCsvMenuProps {
  batch: StatementBatch;
  billingRestricted?: boolean;
  onBillingRestricted?: (message: string) => void;
  onBatchUpdated: (batch: StatementBatch) => void;
}

export function ExportCsvMenu({
  batch,
  billingRestricted = false,
  onBillingRestricted,
  onBatchUpdated,
}: ExportCsvMenuProps) {
  const [open, setOpen] = useState(false);
  const [downloadingFormat, setDownloadingFormat] = useState<ExportFormat | null>(null);
  const [togglingStatus, setTogglingStatus] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const isReconciled = batch.discrepancy_cents === 0 && batch.is_reconciled;
  const isCompleted = batch.status === "completed";
  const canExport = isReconciled && !billingRestricted;

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function toggleCompleted(nextCompleted: boolean) {
    setTogglingStatus(true);
    const res = await markBatchCompletedAction({ batchId: batch.id, completed: nextCompleted });
    setTogglingStatus(false);

    if (!res.ok) {
      if (res.code === ERR_BILLING_INACTIVE && onBillingRestricted) {
        onBillingRestricted(res.message);
        return;
      }
      toast.error(res.message);
      return;
    }
    onBatchUpdated(res.data.batch);
    toast.success(nextCompleted ? "Batch marked as Completed." : "Batch reopened for review.");
  }

  async function handleDownload(format: ExportFormat, label: string) {
    setDownloadingFormat(format);
    const result = await downloadBatchCsv(batch.id, format);
    setDownloadingFormat(null);

    if (!result.ok) {
      if (result.code === ERR_BILLING_INACTIVE && onBillingRestricted) {
        setOpen(false);
        onBillingRestricted(result.message);
        return;
      }
      toast.error(result.message);
      return;
    }

    setOpen(false);
    toast.success(`Exported ${label}: ${result.fileName}`, isCompleted ? undefined : {
      action: { label: "Mark Completed", onClick: () => void toggleCompleted(true) },
    });
  }

  const gateTitle = billingRestricted
    ? "CSV export is locked while your subscription is past due or canceled."
    : isReconciled
      ? "Export reconciled QBO or Xero CSV"
      : "Batch must balance to $0.00 before exporting CSV.";

  return (
    <div ref={containerRef} className="relative inline-block">
      <span title={gateTitle} className="inline-flex">
        <Button
          type="button"
          size="sm"
          disabled={!canExport || downloadingFormat !== null}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
          className="gap-1.5"
        >
          {!canExport ? (
            <Lock className="h-3.5 w-3.5" />
          ) : downloadingFormat ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Download className="h-3.5 w-3.5" />
          )}
          Export Reconciled CSV
          <ChevronDown className="h-3.5 w-3.5 opacity-80" />
        </Button>
      </span>

      {open && canExport && (
        <div
          role="menu"
          aria-label="CSV export formats"
          className="absolute right-0 z-30 mt-2 w-80 rounded-lg border border-slate-200 bg-white p-1.5 shadow-lg"
        >
          <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Select Ledger Format
          </div>
          {EXPORT_FORMAT_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              role="menuitem"
              disabled={downloadingFormat !== null}
              onClick={() => void handleDownload(option.id, option.label)}
              className="flex w-full flex-col items-start gap-0.5 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-emerald-50 disabled:opacity-60"
            >
              <span className="flex w-full items-center justify-between text-xs font-semibold text-slate-900">
                {option.label}
                {downloadingFormat === option.id && (
                  <Loader2 className="h-3 w-3 animate-spin text-emerald-700" />
                )}
              </span>
              <span className="font-mono text-[11px] text-slate-500">{option.columns}</span>
            </button>
          ))}

          <div className="my-1 border-t border-slate-100" />
          <label className="flex cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-2 text-xs hover:bg-slate-50">
            <span className="flex items-center gap-1.5 font-medium text-slate-700">
              <CheckCircle2
                className={isCompleted ? "h-3.5 w-3.5 text-emerald-600" : "h-3.5 w-3.5 text-slate-400"}
              />
              Mark batch as Completed
            </span>
            <input
              type="checkbox"
              checked={isCompleted}
              disabled={togglingStatus}
              onChange={(e) => void toggleCompleted(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
          </label>
        </div>
      )}
    </div>
  );
}
