"use client";

import { useState } from "react";
import type { QuotaSummary } from "@/types/domain";
import { ERR_BILLING_INACTIVE, ERR_CLIENT_LIMIT_REACHED, ERR_PDF_QUOTA_EXCEEDED } from "@/types/domain";

export type UpgradeModalReason =
  | typeof ERR_CLIENT_LIMIT_REACHED
  | typeof ERR_PDF_QUOTA_EXCEEDED
  | typeof ERR_BILLING_INACTIVE
  | null;

export interface BillingModalController {
  open: boolean;
  reason: UpgradeModalReason;
  reasonMessage: string | null;
  setOpen: (nextOpen: boolean) => void;
  openBilling: (reason?: UpgradeModalReason, message?: string | null) => void;
}

export function useBillingModal(): BillingModalController {
  const [open, setOpenState] = useState(false);
  const [reason, setReason] = useState<UpgradeModalReason>(null);
  const [reasonMessage, setReasonMessage] = useState<string | null>(null);

  function setOpen(nextOpen: boolean) {
    setOpenState(nextOpen);
    if (!nextOpen) {
      setReason(null);
      setReasonMessage(null);
    }
  }

  function openBilling(
    nextReason: UpgradeModalReason = null,
    message: string | null = null,
  ) {
    setReason(nextReason);
    setReasonMessage(message);
    setOpenState(true);
  }

  return { open, reason, reasonMessage, setOpen, openBilling };
}

export function getBillingReasonTitle(
  reason: UpgradeModalReason,
  quota: QuotaSummary,
): string {
  switch (reason) {
    case ERR_CLIENT_LIMIT_REACHED:
      return "Client limit reached — upgrade to add more clients";
    case ERR_PDF_QUOTA_EXCEEDED:
      return "PDF page quota exceeded — upgrade to keep sanitizing statements";
    case ERR_BILLING_INACTIVE:
      return quota.subscriptionStatus === "past_due"
        ? "Payment past due — restore your subscription"
        : "Subscription canceled — restore your plan to unlock exports & edits";
    default:
      return "Flat-rate billing built for bookkeepers";
  }
}
