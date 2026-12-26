"use client";

import { useEffect, useId, useState } from "react";
import { FileText, ImagePlus, Paperclip, X } from "lucide-react";
import {
  extractReceiptDisplayName,
  MAX_RECEIPT_FILE_BYTES,
  resolveReceiptMimeType,
} from "@/lib/uncatflow/types";

interface PortalReceiptUploaderProps {
  transactionId: string;
  selectedFile: File | null;
  existingStoragePath: string | null;
  disabled?: boolean;
  onFileSelected: (file: File | null) => void;
  onValidationError: (message: string | null) => void;
}

export function PortalReceiptUploader({
  transactionId,
  selectedFile,
  existingStoragePath,
  disabled = false,
  onFileSelected,
  onValidationError,
}: PortalReceiptUploaderProps) {
  const inputId = useId();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedFile || !selectedFile.type.startsWith("image/")) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  const savedFileName = extractReceiptDisplayName(
    existingStoragePath,
    transactionId,
  );

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    e.target.value = "";
    if (!file) return;

    if (file.size > MAX_RECEIPT_FILE_BYTES) {
      onValidationError("Receipt must be 10 MB or smaller.");
      return;
    }
    if (!resolveReceiptMimeType(file.name, file.type)) {
      onValidationError("Only JPG, PNG, WebP images or PDF receipts are allowed.");
      return;
    }

    onValidationError(null);
    onFileSelected(file);
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label
          htmlFor={inputId}
          className="text-xs font-medium text-slate-700"
        >
          Receipt (optional · JPG, PNG, WebP, PDF up to 10 MB)
        </label>
      </div>

      <input
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"
        capture="environment"
        disabled={disabled}
        onChange={handleChange}
        className="sr-only"
      />

      {selectedFile ? (
        <div className="flex items-center gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5">
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewUrl}
              alt="Selected receipt preview"
              className="h-11 w-11 shrink-0 rounded object-cover border border-emerald-200"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-emerald-100 text-emerald-700">
              <FileText className="h-5 w-5" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-slate-900">
              {selectedFile.name}
            </p>
            <p className="text-[11px] text-emerald-700">
              Ready to upload ({(selectedFile.size / 1024).toFixed(0)} KB)
            </p>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onFileSelected(null)}
            aria-label="Remove selected receipt"
            className="rounded p-1 text-slate-500 hover:bg-emerald-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <label
          htmlFor={inputId}
          className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-3 py-3 text-xs font-medium text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-100"
        >
          <ImagePlus className="h-4 w-4 text-slate-500" />
          <span>{savedFileName ? "Replace Receipt" : "Snap or Upload Receipt"}</span>
        </label>
      )}

      {savedFileName && !selectedFile && (
        <p className="inline-flex max-w-full items-center gap-1.5 rounded bg-slate-100 px-2 py-1 text-[11px] text-slate-700">
          <Paperclip className="h-3 w-3 shrink-0 text-emerald-700" />
          <span className="truncate">Attached: {savedFileName}</span>
        </p>
      )}
    </div>
  );
}
