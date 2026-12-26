"use client";

import { useState, type FormEvent } from "react";
import { Loader2, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { addTransactionAction } from "@/actions/transactions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { parseCurrencyToCents } from "@/lib/reccheck/money";
import type { BatchMutationResult, TransactionType } from "@/types/domain";

interface AddTransactionRowProps {
  batchId: string;
  onAdded: (result: BatchMutationResult) => void;
  onClose: () => void;
}

export function AddTransactionRow({
  batchId,
  onAdded,
  onClose,
}: AddTransactionRowProps) {
  const [txDate, setTxDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState("");
  const [txType, setTxType] = useState<TransactionType>("debit");
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = description.trim();
    const cents = parseCurrencyToCents(amount);

    if (!trimmed) {
      toast.error("Enter a transaction description.");
      return;
    }
    if (cents === null || cents < 0) {
      toast.error("Enter a valid non-negative dollar amount.");
      return;
    }

    setSaving(true);
    const res = await addTransactionAction({
      batchId,
      txDate,
      rawDescription: trimmed,
      txType,
      amountCents: cents,
    });
    setSaving(false);

    if (!res.ok) {
      toast.error(res.message);
      return;
    }

    onAdded(res.data);
    setDescription("");
    setAmount("");
    toast.success("Transaction row added.");
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-2 rounded-lg border border-emerald-200 bg-emerald-50/40 p-3 sm:grid-cols-[9rem_1fr_7.5rem_8rem_auto]"
    >
      <Input
        type="date"
        aria-label="New row date"
        value={txDate}
        onChange={(e) => setTxDate(e.target.value)}
        required
        disabled={saving}
        className="h-8 bg-white font-mono text-xs tabular-nums"
      />
      <Input
        aria-label="New row description"
        placeholder="Merchant or description (e.g., Stripe Payout)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        required
        disabled={saving}
        className="h-8 bg-white text-xs"
      />
      <select
        aria-label="New row type"
        value={txType}
        onChange={(e) => setTxType(e.target.value as TransactionType)}
        disabled={saving}
        className="h-8 rounded-md border border-input bg-white px-2 text-xs font-medium text-slate-800 outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/30"
      >
        <option value="debit">Debit (−)</option>
        <option value="credit">Credit (+)</option>
      </select>
      <Input
        aria-label="New row amount"
        placeholder="0.00"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        required
        disabled={saving}
        className="h-8 bg-white text-right font-mono text-xs tabular-nums"
      />
      <div className="flex items-center justify-end gap-1">
        <Button type="submit" size="sm" disabled={saving} className="h-8">
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
          Save
        </Button>
        <Button type="button" variant="ghost" size="icon" onClick={onClose} disabled={saving} className="h-8 w-8" aria-label="Cancel add row">
          <X className="h-3.5 w-3.5" />
        </Button>
      </div>
    </form>
  );
}
