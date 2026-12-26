"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Clock } from "lucide-react";
import {
  computeCountdownParts,
  formatDeadlineDisplay,
} from "@/lib/uncatflow/date";
import { cn } from "@/lib/utils";

interface OwnersDrawTimerProps {
  deadlineIso: string;
  autoClassifyOwnersDraw: boolean;
  taxNudgeText: string;
}

export function OwnersDrawTimer({
  deadlineIso,
  autoClassifyOwnersDraw,
  taxNudgeText,
}: OwnersDrawTimerProps) {
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const countdown =
    nowMs === null ? null : computeCountdownParts(deadlineIso, nowMs);
  const isOverdue = countdown?.isOverdue ?? false;
  const isRed = isOverdue || (autoClassifyOwnersDraw && (countdown?.isUrgent ?? false));

  return (
    <aside
      role="status"
      aria-live="polite"
      className={cn(
        "sticky top-0 z-30 border-b shadow-sm transition-colors",
        isRed
          ? "border-red-800 bg-red-700 text-white"
          : "border-amber-300 bg-amber-50 text-amber-950",
      )}
    >
      <div className="mx-auto max-w-lg space-y-2 px-4 py-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide">
            {isRed ? (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            ) : (
              <Clock className="h-4 w-4 shrink-0 text-amber-700" />
            )}
            <span>
              {isOverdue
                ? "Overdue — Action Required"
                : autoClassifyOwnersDraw
                  ? "Owner's Draw Tax Consequence"
                  : "Clarification Deadline"}
            </span>
          </div>

          {countdown && (
            <div
              data-testid="countdown-value"
              className={cn(
                "shrink-0 rounded-md px-2 py-0.5 font-mono text-xs font-semibold tabular-nums",
                isRed
                  ? "bg-red-900/60 text-white"
                  : "border border-amber-300 bg-amber-100 text-amber-950",
              )}
            >
              {isOverdue
                ? `Overdue ${countdown.days}d ${countdown.hours}h ${countdown.minutes}m`
                : `${countdown.days}d ${countdown.hours}h ${countdown.minutes}m left`}
            </div>
          )}
        </div>

        <p
          className={cn(
            "text-xs leading-snug",
            isRed ? "text-red-50" : "text-amber-900",
          )}
        >
          {taxNudgeText}
        </p>

        <p
          className={cn(
            "text-[11px] font-medium",
            isRed ? "text-red-100" : "text-amber-800",
          )}
        >
          Deadline: {formatDeadlineDisplay(deadlineIso)}
        </p>
      </div>
    </aside>
  );
}
