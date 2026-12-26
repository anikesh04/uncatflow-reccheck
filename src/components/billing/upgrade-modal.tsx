"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CreditCard, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  createCheckoutSessionAction,
  createCustomerPortalAction,
} from "@/actions/billing";
import { PlanCard } from "@/components/billing/plan-card";
import {
  getBillingReasonTitle,
  type UpgradeModalReason,
} from "@/components/billing/use-billing-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  formatClientsLimitLabel,
  isBillingRestrictedStatus,
  PAYWALL_PLANS,
  SUBSCRIPTION_STATUS_LABELS,
  type PaidPlanTier,
} from "@/lib/stripe/plans";
import { PLAN_LABELS, type QuotaSummary } from "@/types/domain";

interface UpgradeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quota: QuotaSummary;
  reason?: UpgradeModalReason;
  reasonMessage?: string | null;
}

export function UpgradeModal({
  open,
  onOpenChange,
  quota,
  reason = null,
  reasonMessage = null,
}: UpgradeModalProps) {
  const [loadingPlan, setLoadingPlan] = useState<PaidPlanTier | null>(null);
  const [loadingPortal, setLoadingPortal] = useState(false);
  const [billingError, setBillingError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) setBillingError(null);
  }, [open]);

  const isRestricted = isBillingRestrictedStatus(quota.subscriptionStatus);
  const canOpenPortal = quota.hasStripeCustomer || quota.plan !== "free";
  const busy = loadingPlan !== null || loadingPortal;

  async function handleSelectPlan(plan: PaidPlanTier) {
    setBillingError(null);
    setLoadingPlan(plan);
    const res = await createCheckoutSessionAction(plan);
    setLoadingPlan(null);

    if (!res.ok) {
      setBillingError(res.message);
      toast.error(res.message);
      return;
    }
    window.location.assign(res.data.url);
  }

  async function handleManageBilling() {
    setBillingError(null);
    setLoadingPortal(true);
    const res = await createCustomerPortalAction();
    setLoadingPortal(false);

    if (!res.ok) {
      setBillingError(res.message);
      toast.error(res.message);
      return;
    }
    window.location.assign(res.data.url);
  }

  const clientsLimitLabel = formatClientsLimitLabel(
    quota.plan,
    quota.activeClientsLimit,
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setBillingError(null);
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <Badge variant="outline">
              Current: {PLAN_LABELS[quota.plan]}
            </Badge>
            <Badge variant={isRestricted ? "destructive" : "success"}>
              {SUBSCRIPTION_STATUS_LABELS[quota.subscriptionStatus]}
            </Badge>
            <span className="text-[11px] font-medium text-slate-500 tabular-nums">
              PDF {quota.pdfPagesUsed}/{quota.pdfPagesLimit} · Clients{" "}
              {quota.activeClientsCount}/{clientsLimitLabel}
            </span>
          </div>
          <DialogTitle>{getBillingReasonTitle(reason, quota)}</DialogTitle>
          <DialogDescription>
            Simple flat-rate pricing with zero per-client penalties. Upgrade,
            switch, or cancel anytime through Stripe.
          </DialogDescription>
        </DialogHeader>

        {(reason || reasonMessage) && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div className="space-y-0.5">
              {reason && <p className="font-semibold">Action paused ({reason})</p>}
              {reasonMessage && <p>{reasonMessage}</p>}
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {PAYWALL_PLANS.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              currentPlan={quota.plan}
              isRestricted={isRestricted}
              loadingPlan={loadingPlan}
              disabled={busy}
              onSelect={(selected) => void handleSelectPlan(selected)}
            />
          ))}
        </div>

        {billingError && (
          <div
            role="alert"
            className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
          >
            {billingError}
          </div>
        )}

        <DialogFooter className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
          {canOpenPortal ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => void handleManageBilling()}
            >
              {loadingPortal ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CreditCard className="h-3.5 w-3.5" />
              )}
              Manage Billing
            </Button>
          ) : (
            <p className="text-[11px] text-slate-500">
              Secure subscription checkout powered by Stripe.
            </p>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() => {
              setBillingError(null);
              onOpenChange(false);
            }}
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
