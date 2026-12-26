"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, ArrowLeftRight, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  deleteTransactionAction,
  flipTransactionTypeAction,
  updateTransactionAction,
} from "@/actions/transactions";
import { ClientInputCheckbox } from "@/components/reccheck/client-input-checkbox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TableCell, TableRow } from "@/components/ui/table";
import { formatCentsForInput, parseCurrencyToCents } from "@/lib/reccheck/money";
import { cn } from "@/lib/utils";
import type { BatchMutationResult, Transaction } from "@/types/domain";

interface TransactionRowProps {
  tx: Transaction;
  readOnly?: boolean;
  onMutated: (result: BatchMutationResult) => void;
}

export function TransactionRow({
  tx,
  readOnly = false,
  onMutated,
}: TransactionRowProps) {
  const [dateDraft, setDateDraft] = useState(tx.tx_date);
  const [descDraft, setDescDraft] = useState(tx.raw_description);
  const [amountDraft, setAmountDraft] = useState(formatCentsForInput(tx.amount_cents));
  const [busy, setBusy] = useState(false);
  const locked = busy || readOnly;

  useEffect(() => {
    setDateDraft(tx.tx_date);
    setDescDraft(tx.raw_description);
    setAmountDraft(formatCentsForInput(tx.amount_cents));
  }, [tx.tx_date, tx.raw_description, tx.amount_cents]);

  async function runAction(
    fn: () => ReturnType<typeof updateTransactionAction>,
    successMsg?: string,
  ) {
    setBusy(true);
    const res = await fn();
    setBusy(false);
    if (!res.ok) {
      toast.error(res.message);
      setDateDraft(tx.tx_date);
      setDescDraft(tx.raw_description);
      setAmountDraft(formatCentsForInput(tx.amount_cents));
      return;
    }
    onMutated(res.data);
    if (successMsg) toast.success(successMsg);
  }

  function commitAmount() {
    const cents = parseCurrencyToCents(amountDraft);
    if (cents === null || cents < 0) {
      toast.error("Enter a valid non-negative dollar amount.");
      setAmountDraft(formatCentsForInput(tx.amount_cents));
      return;
    }
    if (cents !== tx.amount_cents) {
      void runAction(() => updateTransactionAction({ transactionId: tx.id, amountCents: cents }));
    }
  }

  return (
    <TableRow
      data-anomaly={tx.is_math_anomaly ? "true" : "false"}
      className={cn(
        tx.is_math_anomaly && "border-l-4 border-l-red-500 bg-red-50/70 hover:bg-red-50",
        !tx.is_math_anomaly && tx.needs_client_input && !tx.client_responded_at && "bg-amber-50/35",
      )}
    >
      <TableCell className="w-12 align-top text-center">
        <ClientInputCheckbox tx={tx} readOnly={readOnly} onMutated={onMutated} />
      </TableCell>

      <TableCell className="w-36 align-top">
        <Input
          type="date"
          aria-label="Transaction date"
          value={dateDraft}
          disabled={locked}
          onChange={(e) => setDateDraft(e.target.value)}
          onBlur={() => {
            if (dateDraft && dateDraft !== tx.tx_date) {
              void runAction(() => updateTransactionAction({ transactionId: tx.id, txDate: dateDraft }));
            }
          }}
          className="h-8 px-2 font-mono text-xs tabular-nums"
        />
      </TableCell>

      <TableCell className="min-w-64 align-top">
        <div className="space-y-1">
          <Input
            aria-label="Transaction description"
            value={descDraft}
            disabled={locked}
            onChange={(e) => setDescDraft(e.target.value)}
            onBlur={() => {
              const trimmed = descDraft.trim();
              if (!trimmed) return setDescDraft(tx.raw_description);
              if (trimmed !== tx.raw_description) {
                void runAction(() => updateTransactionAction({ transactionId: tx.id, rawDescription: trimmed }));
              }
            }}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            className="h-8 px-2 text-xs"
          />
          <div className="flex flex-wrap items-center gap-1.5">
            {tx.is_math_anomaly && (
              <span className="inline-flex items-center gap-1 rounded bg-red-100 px-1.5 py-0.5 text-[11px] font-medium text-red-800">
                <AlertTriangle className="h-3 w-3 shrink-0" />
                {tx.anomaly_reason || "Flagged math anomaly — verify sign & amount."}
              </span>
            )}
            {tx.needs_client_input && !tx.client_responded_at && (
              <Badge variant="warning" className="px-1.5 py-0 text-[10px]">
                Needs client input
              </Badge>
            )}
            {tx.client_responded_at && (
              <Badge variant="success" className="px-1.5 py-0 text-[10px]">
                Clarified
              </Badge>
            )}
          </div>
        </div>
      </TableCell>

      <TableCell className="w-32 align-top">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={locked}
          onClick={() =>
            void runAction(
              () => flipTransactionTypeAction(tx.id),
              `Flipped to ${tx.tx_type === "credit" ? "debit" : "credit"}`,
            )
          }
          title="Click to flip between Credit and Debit"
          className={cn(
            "h-8 w-full justify-between px-2 text-xs font-medium",
            tx.tx_type === "credit"
              ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
              : "border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-100",
          )}
        >
          <span>{tx.tx_type === "credit" ? "Credit +" : "Debit −"}</span>
          {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <ArrowLeftRight className="h-3 w-3 opacity-70" />}
        </Button>
      </TableCell>

      <TableCell className="w-36 align-top">
        <Input
          aria-label="Transaction amount"
          value={amountDraft}
          disabled={locked}
          onChange={(e) => setAmountDraft(e.target.value)}
          onBlur={commitAmount}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          className="h-8 px-2 text-right font-mono text-xs tabular-nums"
        />
      </TableCell>

      <TableCell className="w-12 align-top text-right">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={locked}
          aria-label={`Delete row ${tx.raw_description}`}
          onClick={() => void runAction(() => deleteTransactionAction(tx.id), "Transaction row removed")}
          className="h-8 w-8 text-slate-500 hover:bg-red-50 hover:text-red-700"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </TableCell>
    </TableRow>
  );
}
