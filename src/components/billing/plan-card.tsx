"use client";

import { Check, Loader2, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { PaidPlanTier, PlanDefinition } from "@/lib/stripe/plans";
import { cn } from "@/lib/utils";
import type { PlanTier } from "@/types/domain";

interface PlanCardProps {
  plan: PlanDefinition;
  currentPlan: PlanTier;
  isRestricted: boolean;
  loadingPlan: PaidPlanTier | null;
  disabled: boolean;
  onSelect: (plan: PaidPlanTier) => void;
}

export function PlanCard({
  plan,
  currentPlan,
  isRestricted,
  loadingPlan,
  disabled,
  onSelect,
}: PlanCardProps) {
  const paidId = plan.id as PaidPlanTier;
  const isCurrentActive = currentPlan === plan.id && !isRestricted;
  const isBusy = loadingPlan === paidId;

  const buttonLabel = isCurrentActive
    ? "Current Plan"
    : isRestricted && currentPlan === plan.id
      ? `Restore ${plan.name}`
      : `Choose ${plan.name}`;

  return (
    <div
      data-plan-card={plan.id}
      className={cn(
        "flex flex-col justify-between rounded-xl border p-5 transition-shadow",
        plan.highlighted
          ? "border-emerald-500 bg-emerald-50/40 shadow-xs"
          : "border-slate-200 bg-white",
      )}
    >
      <div className="space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-slate-900">
              {plan.name}
            </h3>
            {plan.highlighted && (
              <Badge variant="success" className="gap-1">
                <Sparkles className="h-3 w-3" />
                Best Value
              </Badge>
            )}
            {isCurrentActive && !plan.highlighted && (
              <Badge variant="secondary">Current</Badge>
            )}
          </div>
          <p className="text-xs text-slate-600">{plan.tagline}</p>
        </div>

        <div className="flex items-baseline gap-1">
          <span className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
            ${plan.priceDollars}
          </span>
          <span className="text-xs font-medium text-slate-500">/ month</span>
        </div>

        <div className="flex flex-wrap gap-1.5 text-[11px] font-medium">
          <span className="rounded-md border border-slate-200 bg-white px-2 py-1 text-slate-700">
            {plan.clientsQuotaLabel}
          </span>
          <span className="rounded-md border border-slate-200 bg-white px-2 py-1 text-slate-700">
            {plan.pdfQuotaLabel}
          </span>
        </div>

        <ul className="space-y-2 border-t border-slate-200/70 pt-3">
          {plan.features.map((feature) => (
            <li
              key={feature}
              className="flex items-start gap-2 text-xs text-slate-700"
            >
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </div>

      <Button
        type="button"
        variant={plan.highlighted ? "default" : "outline"}
        disabled={disabled || isCurrentActive}
        onClick={() => onSelect(paidId)}
        className="mt-5 w-full"
      >
        {isBusy && <Loader2 className="h-4 w-4 animate-spin" />}
        {buttonLabel}
      </Button>
    </div>
  );
}
