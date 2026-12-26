"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { toggleNeedsClientInputAction } from "@/actions/transaction-flags";
import type { BatchMutationResult, Transaction } from "@/types/domain";

interface ClientInputCheckboxProps {
  tx: Transaction;
  readOnly?: boolean;
  onMutated: (result: BatchMutationResult) => void;
}

export function ClientInputCheckbox({
  tx,
  readOnly = false,
  onMutated,
}: ClientInputCheckboxProps) {
  const [saving, setSaving] = useState(false);

  async function handleToggle(checked: boolean) {
    setSaving(true);
    const res = await toggleNeedsClientInputAction({
      transactionId: tx.id,
      needsClientInput: checked,
    });
    setSaving(false);

    if (!res.ok) {
      toast.error(res.message);
      return;
    }

    onMutated(res.data);
  }

  return (
    <label
      className="relative inline-flex cursor-pointer items-center justify-center rounded p-1 hover:bg-slate-100"
      title={
        tx.needs_client_input
          ? "Flagged for client clarification"
          : "Flag this transaction for client input"
      }
    >
      <input
        type="checkbox"
        aria-label={`Needs client input for ${tx.raw_description}`}
        checked={tx.needs_client_input}
        disabled={saving || readOnly}
        onChange={(e) => void handleToggle(e.target.checked)}
        className="h-4 w-4 cursor-pointer rounded border-slate-300 text-amber-600 accent-amber-600 focus:ring-amber-500 disabled:opacity-40"
      />
      {saving && (
        <Loader2 className="pointer-events-none absolute h-3.5 w-3.5 animate-spin text-amber-700" />
      )}
    </label>
  );
}
