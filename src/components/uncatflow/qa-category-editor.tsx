"use client";

import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { updateFinalCategoryAction } from "@/actions/review";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Transaction } from "@/types/domain";

interface QaCategoryEditorProps {
  tx: Transaction;
  readOnly?: boolean;
  onTransactionUpdated: (tx: Transaction) => void;
}

export function QaCategoryEditor({
  tx,
  readOnly = false,
  onTransactionUpdated,
}: QaCategoryEditorProps) {
  const [draft, setDraft] = useState(tx.final_category ?? "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(tx.final_category ?? "");
  }, [tx.final_category]);

  const hintApproved =
    Boolean(tx.client_category_hint) &&
    tx.final_category === tx.client_category_hint;

  async function saveCategory(nextValue: string, toastMessage?: string) {
    const trimmed = nextValue.trim();
    const current = tx.final_category ?? "";
    if (trimmed === current && !toastMessage) return;

    setSaving(true);
    const res = await updateFinalCategoryAction({
      transactionId: tx.id,
      finalCategory: trimmed || null,
    });
    setSaving(false);

    if (!res.ok) {
      toast.error(res.message);
      setDraft(current);
      return;
    }

    onTransactionUpdated(res.data.transaction);
    toast.success(
      toastMessage ??
        (trimmed ? `Saved category "${trimmed}".` : "Cleared final category."),
    );
  }

  return (
    <div className="space-y-1.5 md:col-span-5">
      <label
        htmlFor={`final-cat-${tx.id}`}
        className="text-[11px] font-semibold uppercase tracking-wider text-slate-500"
      >
        Final Category
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          id={`final-cat-${tx.id}`}
          value={draft}
          disabled={saving || readOnly}
          placeholder="Assign ledger category..."
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => void saveCategory(draft)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur();
            }
          }}
          className="h-8 min-w-[180px] flex-1 text-xs"
        />
        {tx.client_category_hint && (
          <Button
            type="button"
            size="sm"
            variant={hintApproved ? "outline" : "default"}
            disabled={saving || hintApproved || readOnly}
            onClick={() => {
              const hint = tx.client_category_hint ?? "";
              setDraft(hint);
              void saveCategory(hint, `Approved hint "${hint}".`);
            }}
            className={cn(
              "h-8 shrink-0 text-xs",
              hintApproved &&
                "border-emerald-300 bg-emerald-50 text-emerald-800",
            )}
          >
            {saving ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Check className="h-3 w-3" />
            )}
            {hintApproved ? "Approved" : "Approve Hint"}
          </Button>
        )}
      </div>
    </div>
  );
}
