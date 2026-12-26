"use client";

import { CheckCircle2, Clock, FileText, Gavel } from "lucide-react";
import { QaCategoryEditor } from "@/components/uncatflow/qa-category-editor";
import { Badge } from "@/components/ui/badge";
import { formatCents } from "@/lib/reccheck/money";
import { formatTxDate } from "@/lib/uncatflow/date";
import {
  getQaReviewStatus,
  isReceiptImagePath,
} from "@/lib/uncatflow/review-types";
import { extractReceiptDisplayName } from "@/lib/uncatflow/types";
import { cn } from "@/lib/utils";
import type { Transaction } from "@/types/domain";

interface QaReviewRowProps {
  tx: Transaction;
  signedReceiptUrl: string | null;
  readOnly?: boolean;
  onTransactionUpdated: (tx: Transaction) => void;
  onPreviewReceipt: (txId: string) => void;
}

export function QaReviewRow({
  tx,
  signedReceiptUrl,
  readOnly = false,
  onTransactionUpdated,
  onPreviewReceipt,
}: QaReviewRowProps) {
  const status = getQaReviewStatus(tx);
  const receiptName = extractReceiptDisplayName(tx.receipt_storage_path, tx.id);
  const isImageReceipt = isReceiptImagePath(tx.receipt_storage_path);

  return (
    <article
      data-qa-status={status}
      className={cn(
        "rounded-lg border bg-white p-4 shadow-xs transition-colors",
        status === "owners_draw" &&
          "border-l-4 border-l-red-500 border-red-200 bg-red-50/25",
        status === "answered" &&
          "border-l-4 border-l-emerald-500 border-slate-200",
        status === "pending" &&
          "border-l-4 border-l-amber-400 border-amber-200 bg-amber-50/25",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            {status === "owners_draw" && (
              <Badge variant="destructive">
                <Gavel className="h-3 w-3" />
                Owner&apos;s Draw
              </Badge>
            )}
            {status === "answered" && (
              <Badge variant="success">
                <CheckCircle2 className="h-3 w-3" />
                Answered
              </Badge>
            )}
            {status === "pending" && (
              <Badge variant="warning">
                <Clock className="h-3 w-3" />
                Pending Client
              </Badge>
            )}
            <span className="font-mono text-xs text-slate-500">
              {formatTxDate(tx.tx_date)}
            </span>
          </div>
          <h3 className="text-sm font-semibold text-slate-900">
            {tx.raw_description}
          </h3>
        </div>

        <span
          className={cn(
            "font-mono text-sm font-semibold tabular-nums",
            tx.tx_type === "credit" ? "text-emerald-700" : "text-slate-900",
          )}
        >
          {tx.tx_type === "credit" ? "+" : "−"}
          {formatCents(tx.amount_cents)}
        </span>
      </div>

      <div className="mt-3 grid gap-4 border-t border-slate-100 pt-3 md:grid-cols-12">
        <div className="space-y-2 md:col-span-5">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Client Note
            </span>
            <p className="mt-0.5 text-xs text-slate-800">
              {tx.client_note ? (
                tx.client_note
              ) : (
                <span className="italic text-slate-400">
                  No response submitted yet.
                </span>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Client Hint:
            </span>
            {tx.client_category_hint ? (
              <Badge variant="outline" className="font-medium">
                {tx.client_category_hint}
              </Badge>
            ) : (
              <span className="text-xs italic text-slate-400">None</span>
            )}
          </div>
        </div>

        <div className="flex flex-col justify-center md:col-span-2">
          <span className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Receipt
          </span>
          {receiptName ? (
            <button
              type="button"
              onClick={() => onPreviewReceipt(tx.id)}
              className="group inline-flex max-w-full items-center gap-2 rounded-md border border-slate-200 bg-slate-50 p-1.5 text-left transition-colors hover:border-emerald-400 hover:bg-emerald-50"
            >
              {isImageReceipt && signedReceiptUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={signedReceiptUrl}
                  alt={receiptName}
                  className="h-9 w-9 shrink-0 rounded border border-slate-200 object-cover"
                />
              ) : (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-slate-200 bg-white text-slate-600">
                  <FileText className="h-4 w-4" />
                </span>
              )}
              <span className="truncate text-[11px] font-medium text-slate-700 group-hover:text-emerald-800">
                {receiptName}
              </span>
            </button>
          ) : (
            <span className="text-xs italic text-slate-400">No receipt</span>
          )}
        </div>

        <QaCategoryEditor
          tx={tx}
          readOnly={readOnly}
          onTransactionUpdated={onTransactionUpdated}
        />
      </div>
    </article>
  );
}
