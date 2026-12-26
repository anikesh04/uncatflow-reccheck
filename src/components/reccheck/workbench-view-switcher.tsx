"use client";

import { ClipboardList, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";

export type WorkbenchView = "ledger" | "qa";

interface WorkbenchViewSwitcherProps {
  activeView: WorkbenchView;
  onChange: (view: WorkbenchView) => void;
  totalRows: number;
  answeredCount: number;
  pendingCount: number;
  ownersDrawCount: number;
}

export function WorkbenchViewSwitcher({
  activeView,
  onChange,
  totalRows,
  answeredCount,
  pendingCount,
  ownersDrawCount,
}: WorkbenchViewSwitcherProps) {
  const flaggedTotal = answeredCount + pendingCount + ownersDrawCount;

  return (
    <div
      role="tablist"
      aria-label="Workbench view"
      className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-100/90 p-1"
    >
      <button
        type="button"
        role="tab"
        aria-selected={activeView === "ledger"}
        onClick={() => onChange("ledger")}
        className={cn(
          "inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
          activeView === "ledger"
            ? "bg-white text-slate-900 shadow-xs"
            : "text-slate-600 hover:text-slate-900",
        )}
      >
        <ClipboardList className="h-3.5 w-3.5" />
        <span>Reconciliation Ledger</span>
        <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums">
          {totalRows}
        </span>
      </button>

      <button
        type="button"
        role="tab"
        aria-selected={activeView === "qa"}
        onClick={() => onChange("qa")}
        className={cn(
          "inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
          activeView === "qa"
            ? "bg-white text-slate-900 shadow-xs"
            : "text-slate-600 hover:text-slate-900",
        )}
      >
        <MessageSquare className="h-3.5 w-3.5" />
        <span>Client Q&amp;A Review</span>
        {flaggedTotal > 0 ? (
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800 tabular-nums">
            {answeredCount} Answered · {pendingCount} Pending · {ownersDrawCount}{" "}
            Owner&apos;s Draw
          </span>
        ) : (
          <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-500">
            0
          </span>
        )}
      </button>
    </div>
  );
}
