"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { updateBatchBalancesAction } from "@/actions/batches";
import {
  EditableBalanceCard,
  ReadOnlyMetricCard,
} from "@/components/reccheck/math-balance-cards";
import { Badge } from "@/components/ui/badge";
import { formatCents } from "@/lib/reccheck/money";
import { cn } from "@/lib/utils";
import type { StatementBatch } from "@/types/domain";

interface MathStatusBarProps {
  batch: StatementBatch;
  readOnly?: boolean;
  onBatchUpdated: (batch: StatementBatch) => void;
}

export function MathStatusBar({
  batch,
  readOnly = false,
  onBatchUpdated,
}: MathStatusBarProps) {
  const [saving, setSaving] = useState(false);

  const expectedClosingCents =
    batch.opening_balance_cents +
    batch.total_credits_cents -
    batch.total_debits_cents;
  const isReconciled = batch.discrepancy_cents === 0;

  async function commitBalance(field: "opening" | "closing", cents: number) {
    setSaving(true);
    const res = await updateBatchBalancesAction({
      batchId: batch.id,
      ...(field === "opening"
        ? { openingBalanceCents: cents }
        : { closingBalanceCents: cents }),
    });
    setSaving(false);

    if (!res.ok) {
      toast.error(res.message);
      return;
    }

    onBatchUpdated(res.data.batch);
    toast.success(
      res.data.batch.discrepancy_cents === 0
        ? "Balances updated — batch is RECONCILED ($0.00 variance)."
        : `Balances updated — variance is ${formatCents(res.data.batch.discrepancy_cents)}.`,
    );
  }

  return (
    <section
      aria-label="Math status bar"
      className={cn(
        "sticky top-0 z-20 border-b shadow-xs transition-colors",
        isReconciled
          ? "border-emerald-200 bg-emerald-50/95 backdrop-blur-xs"
          : "border-red-300 bg-red-50/95 backdrop-blur-xs",
      )}
    >
      <div className="mx-auto max-w-7xl px-4 py-3 lg:px-8">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {isReconciled ? (
              <>
                <Badge variant="success" className="text-xs font-semibold">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  RECONCILED
                </Badge>
                <span className="text-xs font-medium text-emerald-900">
                  Math gate passed — exact $0.00 variance.
                </span>
              </>
            ) : (
              <>
                <Badge variant="destructive" className="text-xs font-semibold">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  EXCEPTION
                </Badge>
                <span className="text-xs font-semibold text-red-900">
                  Discrepancy detected ({formatCents(batch.discrepancy_cents)}) — edit flagged rows, flip debit/credit, or adjust header balances.
                </span>
              </>
            )}
          </div>
          {saving && (
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Saving balance...
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          <EditableBalanceCard
            id="opening-balance-input"
            label="Opening Balance"
            cents={batch.opening_balance_cents}
            disabled={saving || readOnly}
            onCommit={(cents) => void commitBalance("opening", cents)}
          />
          <ReadOnlyMetricCard label="+ Credits" cents={batch.total_credits_cents} tone="credit" />
          <ReadOnlyMetricCard label="− Debits" cents={batch.total_debits_cents} />
          <ReadOnlyMetricCard label="Expected Closing" cents={expectedClosingCents} />
          <EditableBalanceCard
            id="closing-balance-input"
            label="Actual Closing"
            cents={batch.closing_balance_cents}
            disabled={saving || readOnly}
            onCommit={(cents) => void commitBalance("closing", cents)}
          />
          <ReadOnlyMetricCard
            label="Discrepancy"
            cents={batch.discrepancy_cents}
            tone={isReconciled ? "reconciled" : "exception"}
            testId="discrepancy-variance"
          />
        </div>
      </div>
    </section>
  );
}
