"use client";

import { useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  ExternalLink,
  FileText,
  ImageOff,
  Loader2,
  RefreshCw,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { refreshReceiptSignedUrlAction } from "@/actions/review-status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCents } from "@/lib/reccheck/money";
import { formatTxDate } from "@/lib/uncatflow/date";
import { isReceiptImagePath, isReceiptPdfPath } from "@/lib/uncatflow/review-types";
import { extractReceiptDisplayName } from "@/lib/uncatflow/types";
import type { Transaction } from "@/types/domain";

interface ReceiptPreviewSheetProps {
  transaction: Transaction | null;
  signedUrl: string | null;
  onClose: () => void;
  onUrlRefreshed: (transactionId: string, signedUrl: string) => void;
}

export function ReceiptPreviewSheet({
  transaction,
  signedUrl,
  onClose,
  onUrlRefreshed,
}: ReceiptPreviewSheetProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const open = Boolean(transaction);
  const displayName = transaction
    ? (extractReceiptDisplayName(transaction.receipt_storage_path, transaction.id) ?? "receipt")
    : "";
  const isImage = isReceiptImagePath(transaction?.receipt_storage_path ?? null);
  const isPdf = isReceiptPdfPath(transaction?.receipt_storage_path ?? null);
  const hasLoadError = Boolean(signedUrl && failedUrl === signedUrl);

  async function handleRefresh() {
    if (!transaction) return;
    setRefreshing(true);
    const res = await refreshReceiptSignedUrlAction(transaction.id);
    setRefreshing(false);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    setFailedUrl(null);
    onUrlRefreshed(res.data.transactionId, res.data.signedUrl);
    toast.success("Receipt preview link refreshed.");
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[1px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col border-l border-slate-200 bg-white shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div className="min-w-0 space-y-1">
              <DialogPrimitive.Title className="truncate text-sm font-semibold text-slate-900">
                {displayName}
              </DialogPrimitive.Title>
              {transaction && (
                <p className="truncate text-xs text-slate-500">
                  {transaction.raw_description} ·{" "}
                  {formatTxDate(transaction.tx_date)} ·{" "}
                  <span className="font-mono font-medium text-slate-700 tabular-nums">
                    {transaction.tx_type === "debit" ? "−" : "+"}
                    {formatCents(transaction.amount_cents)}
                  </span>
                </p>
              )}
            </div>
            <DialogPrimitive.Close
              aria-label="Close receipt preview"
              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>
          </div>

          <div className="flex flex-1 items-center justify-center overflow-auto bg-slate-100 p-4">
            {!signedUrl || hasLoadError ? (
              <div className="flex max-w-sm flex-col items-center gap-3 rounded-lg border border-slate-200 bg-white p-6 text-center">
                <ImageOff className="h-8 w-8 text-slate-400" />
                <p className="text-xs text-slate-600">
                  {hasLoadError
                    ? "This signed receipt link expired or could not be rendered."
                    : "No active preview link is available for this receipt."}
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={refreshing}
                  onClick={() => void handleRefresh()}
                >
                  {refreshing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  Refresh Signed Link
                </Button>
              </div>
            ) : isImage ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={signedUrl}
                alt={`Receipt for ${transaction?.raw_description ?? "transaction"}`}
                onError={() => setFailedUrl(signedUrl)}
                className="max-h-full max-w-full rounded-md border border-slate-200 bg-white object-contain shadow-xs"
              />
            ) : isPdf ? (
              <iframe
                src={signedUrl}
                title={displayName}
                className="h-full min-h-[60vh] w-full rounded-md border border-slate-200 bg-white"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 rounded-lg border border-slate-200 bg-white p-6 text-center">
                <FileText className="h-8 w-8 text-slate-500" />
                <p className="text-xs text-slate-600">
                  Preview unavailable for this file type. Open it directly below.
                </p>
              </div>
            )}
          </div>

          {transaction && (
            <div className="space-y-3 border-t border-slate-200 bg-white px-5 py-4">
              <div className="grid gap-2 text-xs sm:grid-cols-2">
                <div>
                  <span className="font-semibold text-slate-500">Client Note</span>
                  <p className="mt-0.5 text-slate-800">
                    {transaction.client_note || "—"}
                  </p>
                </div>
                <div className="space-y-1">
                  <span className="font-semibold text-slate-500">Categories</span>
                  <div className="flex flex-wrap gap-1.5">
                    {transaction.client_category_hint && (
                      <Badge variant="outline">
                        Hint: {transaction.client_category_hint}
                      </Badge>
                    )}
                    {transaction.final_category && (
                      <Badge variant="success">
                        Final: {transaction.final_category}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={refreshing}
                  onClick={() => void handleRefresh()}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Refresh Link
                </Button>
                {signedUrl && (
                  <Button asChild size="sm">
                    <a
                      href={signedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Open / Download Receipt
                    </a>
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
