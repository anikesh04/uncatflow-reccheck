"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { submitClientResponseAction } from "@/actions/portal";
import { PortalReceiptUploader } from "@/components/uncatflow/portal-receipt-uploader";
import { PortalTxHeader } from "@/components/uncatflow/portal-tx-header";
import { Button } from "@/components/ui/button";
import {
  CLIENT_CATEGORY_HINTS,
  type MagicLinkTransaction,
} from "@/lib/uncatflow/types";
import { uploadClientReceipt } from "@/lib/uncatflow/upload-receipt-client";
import { cn } from "@/lib/utils";

interface PortalTransactionCardProps {
  magicToken: string;
  tx: MagicLinkTransaction;
  index: number;
  total: number;
  onSubmitted: (updated: MagicLinkTransaction) => void;
}

export function PortalTransactionCard({
  magicToken,
  tx,
  index,
  total,
  onSubmitted,
}: PortalTransactionCardProps) {
  const [note, setNote] = useState(tx.client_note ?? "");
  const [categoryHint, setCategoryHint] = useState(tx.client_category_hint ?? "");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const isClarified = Boolean(tx.client_responded_at);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedNote = note.trim();
    if (trimmedNote.length < 2) {
      toast.error("Please add a short business purpose or vendor note.");
      return;
    }

    setSaving(true);
    setUploadError(null);

    let receiptStoragePath = tx.receipt_storage_path;
    if (selectedFile) {
      const uploadRes = await uploadClientReceipt({
        magicToken,
        transactionId: tx.id,
        file: selectedFile,
      });
      if (!uploadRes.ok) {
        setSaving(false);
        setUploadError(uploadRes.message);
        toast.error(uploadRes.message);
        return;
      }
      receiptStoragePath = uploadRes.storagePath;
    }

    const res = await submitClientResponseAction({
      token: magicToken,
      transactionId: tx.id,
      clientNote: trimmedNote,
      clientCategoryHint: categoryHint || null,
      receiptStoragePath,
    });
    setSaving(false);

    if (!res.ok) {
      toast.error(res.message);
      return;
    }

    setSelectedFile(null);
    onSubmitted({
      ...tx,
      client_note: trimmedNote,
      client_category_hint: categoryHint || null,
      receipt_storage_path: receiptStoragePath,
      client_responded_at: res.data.submittedAt,
      auto_classified_owners_draw: false,
    });
    toast.success(isClarified ? "Response updated." : "Clarification saved!");
  }

  return (
    <article
      data-testid={`portal-tx-card-${index + 1}`}
      className={cn(
        "rounded-xl border bg-white p-4 shadow-xs transition-colors",
        isClarified ? "border-emerald-200 bg-emerald-50/20" : "border-slate-200",
      )}
    >
      <PortalTxHeader
        tx={tx}
        index={index}
        total={total}
        isClarified={isClarified}
      />

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
        <div className="space-y-1">
          <label
            htmlFor={`note-${tx.id}`}
            className="text-xs font-medium text-slate-700"
          >
            Business purpose / vendor note
          </label>
          <textarea
            id={`note-${tx.id}`}
            rows={2}
            value={note}
            disabled={saving}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g., Printer ink for front office or client lunch..."
            className="w-full rounded-md border border-input bg-white px-3 py-2 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor={`cat-${tx.id}`}
            className="text-xs font-medium text-slate-700"
          >
            Category hint
          </label>
          <select
            id={`cat-${tx.id}`}
            value={categoryHint}
            disabled={saving}
            onChange={(e) => setCategoryHint(e.target.value)}
            className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm text-slate-900 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          >
            <option value="">Select a category (optional)</option>
            {CLIENT_CATEGORY_HINTS.map((hint) => (
              <option key={hint} value={hint}>
                {hint}
              </option>
            ))}
          </select>
        </div>

        <PortalReceiptUploader
          transactionId={tx.id}
          selectedFile={selectedFile}
          existingStoragePath={tx.receipt_storage_path}
          disabled={saving}
          onFileSelected={setSelectedFile}
          onValidationError={setUploadError}
        />

        {uploadError && (
          <p className="text-xs font-medium text-red-700">{uploadError}</p>
        )}

        <Button
          type="submit"
          disabled={saving}
          variant={isClarified ? "outline" : "default"}
          className="h-10 w-full"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {selectedFile ? "Uploading & Saving..." : "Saving..."}
            </>
          ) : isClarified ? (
            "Update Response"
          ) : (
            "Submit Clarification"
          )}
        </Button>
      </form>
    </article>
  );
}
