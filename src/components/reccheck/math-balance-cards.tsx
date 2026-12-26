"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { formatCents, formatCentsForInput, parseCurrencyToCents } from "@/lib/reccheck/money";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface EditableBalanceCardProps {
  id: string;
  label: string;
  cents: number;
  disabled: boolean;
  onCommit: (nextCents: number) => void;
}

export function EditableBalanceCard({
  id,
  label,
  cents,
  disabled,
  onCommit,
}: EditableBalanceCardProps) {
  const [draft, setDraft] = useState(formatCentsForInput(cents));

  useEffect(() => {
    setDraft(formatCentsForInput(cents));
  }, [cents]);

  function handleBlur() {
    const parsed = parseCurrencyToCents(draft);
    if (parsed === null) {
      toast.error("Enter a valid dollar amount (e.g., 1250.00 or -50.00).");
      setDraft(formatCentsForInput(cents));
      return;
    }
    if (parsed !== cents) {
      onCommit(parsed);
    }
  }

  return (
    <div className="rounded-md border border-slate-200/80 bg-white px-2.5 py-2">
      <label
        htmlFor={id}
        className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500"
      >
        {label}
      </label>
      <Input
        id={id}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        disabled={disabled}
        className="mt-1 h-7 px-2 font-mono text-xs tabular-nums"
      />
    </div>
  );
}

interface ReadOnlyMetricCardProps {
  label: string;
  cents: number;
  tone?: "default" | "credit" | "reconciled" | "exception";
  testId?: string;
}

export function ReadOnlyMetricCard({
  label,
  cents,
  tone = "default",
  testId,
}: ReadOnlyMetricCardProps) {
  return (
    <div
      className={cn(
        "rounded-md border px-2.5 py-2",
        tone === "reconciled"
          ? "border-emerald-300 bg-emerald-100/70"
          : tone === "exception"
            ? "border-red-300 bg-red-100/80"
            : "border-slate-200/80 bg-white",
      )}
    >
      <p
        className={cn(
          "text-[10px] font-semibold uppercase tracking-wider",
          tone === "reconciled" || tone === "exception"
            ? "text-slate-600"
            : "text-slate-500",
        )}
      >
        {label}
      </p>
      <p
        data-testid={testId}
        className={cn(
          "mt-1.5 font-mono text-sm tabular-nums",
          tone === "credit" && "font-semibold text-emerald-700",
          tone === "default" && "font-semibold text-slate-900",
          tone === "reconciled" && "font-bold text-emerald-800",
          tone === "exception" && "font-bold text-red-800",
        )}
      >
        {formatCents(cents)}
      </p>
    </div>
  );
}
