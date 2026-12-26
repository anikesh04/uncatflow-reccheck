"use client";

import { AlertTriangle, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isBillingRestrictedStatus } from "@/lib/stripe/plans";
import type { SubscriptionStatus } from "@/types/domain";

interface BillingStatusBannerProps {
  status: SubscriptionStatus;
  onManageBilling: () => void;
  className?: string;
}

export function BillingStatusBanner({
  status,
  onManageBilling,
  className,
}: BillingStatusBannerProps) {
  if (!isBillingRestrictedStatus(status)) {
    return null;
  }

  const isPastDue = status === "past_due";

  return (
    <div
      role="alert"
      data-billing-status={status}
      className={
        className ??
        "border-b border-red-300 bg-red-50 px-4 py-3 text-red-900 lg:px-8"
      }
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-xs sm:items-center">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 sm:mt-0" />
          <p>
            <span className="font-semibold">
              Billing Restricted ({isPastDue ? "Past Due" : "Canceled"}):
            </span>{" "}
            Existing batches are currently read-only and CSV exports are locked
            until your subscription is restored.
          </p>
        </div>

        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={onManageBilling}
          className="shrink-0"
        >
          <CreditCard className="h-3.5 w-3.5" />
          Manage Billing / Restore Plan
        </Button>
      </div>
    </div>
  );
}
