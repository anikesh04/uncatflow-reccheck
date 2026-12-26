"use client";

import { useState } from "react";
import { Gavel, Loader2, MessageSquareDashed } from "lucide-react";
import { toast } from "sonner";
import { applyOwnersDrawSweepAction } from "@/actions/review";
import { QaReviewRow } from "@/components/uncatflow/qa-review-row";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getQaReviewStatus,
  OWNERS_DRAW_CATEGORY,
} from "@/lib/uncatflow/review-types";
import type { Transaction } from "@/types/domain";

interface QaReviewPanelProps {
  batchId: string;
  flaggedRows: Transaction[];
  receiptUrls: Record<string, string>;
  readOnly?: boolean;
  onTransactionUpdated: (tx: Transaction) => void;
  onBulkTransactionsUpdated: (rows: Transaction[]) => void;
  onPreviewReceipt: (txId: string) => void;
}

export function QaReviewPanel({
  batchId,
  flaggedRows,
  receiptUrls,
  readOnly = false,
  onTransactionUpdated,
  onBulkTransactionsUpdated,
  onPreviewReceipt,
}: QaReviewPanelProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sweeping, setSweeping] = useState(false);

  const unansweredRows = flaggedRows.filter((t) => !t.client_responded_at);
  const answeredCount = flaggedRows.filter(
    (t) => getQaReviewStatus(t) === "answered",
  ).length;
  const pendingCount = flaggedRows.filter(
    (t) => getQaReviewStatus(t) === "pending",
  ).length;
  const ownersDrawCount = flaggedRows.filter(
    (t) => getQaReviewStatus(t) === "owners_draw",
  ).length;
  const sweepableCount = unansweredRows.filter(
    (t) => !t.auto_classified_owners_draw,
  ).length;

  async function handleConfirmSweep() {
    setSweeping(true);
    const res = await applyOwnersDrawSweepAction({ batchId });
    setSweeping(false);

    if (!res.ok) {
      toast.error(res.message);
      return;
    }

    onBulkTransactionsUpdated(res.data.updatedTransactions);
    setConfirmOpen(false);
    toast.success(
      res.data.updatedCount === 1
        ? `Classified 1 unanswered row as ${OWNERS_DRAW_CATEGORY}.`
        : `Classified ${res.data.updatedCount} unanswered rows as ${OWNERS_DRAW_CATEGORY}.`,
    );
  }

  return (
    <section aria-label="Client Q&A review" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Client Q&amp;A Review
            </h2>
            <Badge variant="success">{answeredCount} Answered</Badge>
            <Badge variant={pendingCount > 0 ? "warning" : "outline"}>
              {pendingCount} Pending
            </Badge>
            <Badge variant={ownersDrawCount > 0 ? "destructive" : "outline"}>
              {ownersDrawCount} Owner&apos;s Draw
            </Badge>
          </div>
          <p className="text-xs text-slate-500">
            Review client clarifications, inspect receipts, approve category
            hints, or sweep unanswered items to Owner&apos;s Draw.
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          variant={sweepableCount > 0 ? "destructive" : "outline"}
          disabled={sweepableCount === 0 || sweeping || readOnly}
          onClick={() => setConfirmOpen(true)}
          className="shrink-0"
        >
          <Gavel className="h-3.5 w-3.5" />
          Apply Owner&apos;s Draw to {sweepableCount} Unanswered Item
          {sweepableCount === 1 ? "" : "s"}
        </Button>
      </div>

      {flaggedRows.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <MessageSquareDashed className="h-7 w-7 text-slate-400" />
          <p className="text-xs text-slate-600">
            No transactions are flagged for client input yet. Switch to
            Reconciliation Ledger and check &quot;Client?&quot; on any ambiguous
            rows.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {flaggedRows.map((tx) => (
            <QaReviewRow
              key={tx.id}
              tx={tx}
              signedReceiptUrl={receiptUrls[tx.id] ?? null}
              readOnly={readOnly}
              onTransactionUpdated={onTransactionUpdated}
              onPreviewReceipt={onPreviewReceipt}
            />
          ))}
        </div>
      )}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Apply Owner&apos;s Draw Consequence?</DialogTitle>
            <DialogDescription>
              This will classify{" "}
              <strong>
                {sweepableCount} unanswered flagged item
                {sweepableCount === 1 ? "" : "s"}
              </strong>{" "}
              (where the client has not responded) as{" "}
              <strong>&quot;{OWNERS_DRAW_CATEGORY}&quot;</strong>. You can still
              override any row&apos;s category afterward.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={sweeping}
              onClick={() => setConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={sweeping}
              onClick={() => void handleConfirmSweep()}
            >
              {sweeping && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Confirm Sweep
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
