"use client";

import { FileText, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatClientsLimitLabel, isBillingRestrictedStatus } from "@/lib/stripe/plans";
import { cn } from "@/lib/utils";
import { PLAN_LABELS, type QuotaSummary } from "@/types/domain";

interface UsageQuotaPillProps {
  quota: QuotaSummary;
  onClick?: () => void;
  className?: string;
}

export function UsageQuotaPill({
  quota,
  onClick,
  className,
}: UsageQuotaPillProps) {
  const isRestricted = isBillingRestrictedStatus(quota.subscriptionStatus);
  const pagesAtLimit = quota.pdfPagesUsed >= quota.pdfPagesLimit;
  const pagesNearLimit =
    !pagesAtLimit &&
    quota.pdfPagesLimit > 0 &&
    quota.pdfPagesUsed / quota.pdfPagesLimit >= 0.8;

  const clientsAtLimit =
    !quota.isUnlimitedClients &&
    quota.activeClientsCount >= quota.activeClientsLimit;

  const clientsLimitLabel = formatClientsLimitLabel(
    quota.plan,
    quota.activeClientsLimit,
  );
  const clientsLabel = `${quota.activeClientsCount}/${clientsLimitLabel}`;

  const content = (
    <>
      <Badge
        variant={isRestricted ? "destructive" : "outline"}
        className={cn(
          !isRestricted && "border-slate-300 bg-white text-slate-700",
        )}
      >
        {PLAN_LABELS[quota.plan]}
        {isRestricted
          ? quota.subscriptionStatus === "past_due"
            ? " · Past Due"
            : " · Canceled"
          : ""}
      </Badge>

      <span
        className={cn(
          "inline-flex items-center gap-1.5 font-medium tabular-nums",
          pagesAtLimit
            ? "text-red-700"
            : pagesNearLimit
              ? "text-amber-700"
              : "text-slate-700",
        )}
      >
        <FileText className="h-3.5 w-3.5 text-slate-500" />
        PDF Pages Used:{" "}
        <span className="font-semibold">
          {quota.pdfPagesUsed}/{quota.pdfPagesLimit}
        </span>
      </span>

      <span className="hidden h-3 w-px bg-slate-300 sm:inline-block" />

      <span
        className={cn(
          "inline-flex items-center gap-1.5 font-medium tabular-nums",
          clientsAtLimit ? "text-red-700" : "text-slate-700",
        )}
      >
        <Users className="h-3.5 w-3.5 text-slate-500" />
        Clients: <span className="font-semibold">{clientsLabel}</span>
      </span>
    </>
  );

  const sharedClass = cn(
    "flex flex-wrap items-center gap-2 rounded-full border px-3 py-1 text-xs transition-colors",
    isRestricted
      ? "border-red-300 bg-red-50 hover:bg-red-100/80"
      : "border-slate-200 bg-slate-50",
    onClick &&
      !isRestricted &&
      "cursor-pointer hover:border-emerald-300 hover:bg-emerald-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40",
    className,
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label="Usage quota summary — click to manage billing or upgrade plan"
        title="Click to view plans or manage billing"
        className={sharedClass}
      >
        {content}
      </button>
    );
  }

  return (
    <div className={sharedClass} aria-label="Usage quota summary">
      {content}
    </div>
  );
}
