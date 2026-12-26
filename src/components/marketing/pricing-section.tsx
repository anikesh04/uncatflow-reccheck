import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PLAN_CONFIG, type PlanDefinition } from "@/lib/stripe/plans";
import { cn } from "@/lib/utils";

interface PricingSectionProps {
  isAuthenticated: boolean;
}

const PRICING_TIERS: readonly PlanDefinition[] = [
  PLAN_CONFIG.free,
  PLAN_CONFIG.solo_19,
  PLAN_CONFIG.pro_29,
];

function getTierCtaLabel(plan: PlanDefinition, isAuthenticated: boolean): string {
  if (isAuthenticated) return "Open Dashboard";
  if (plan.id === "free") return "Start Free Trial";
  return `Start with ${plan.name}`;
}

export function PricingSection({ isAuthenticated }: PricingSectionProps) {
  const ctaHref = isAuthenticated ? "/dashboard" : "/login";

  return (
    <section
      id="pricing"
      className="scroll-mt-20 border-b border-slate-200 bg-slate-50"
    >
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-2xl space-y-3 text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            Pricing
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Simple flat-rate pricing that scales with your firm
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            Start free with one live client. Upgrade only when you need more
            active clients or monthly PDF sanitizer pages.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {PRICING_TIERS.map((plan) => (
            <div
              key={plan.id}
              className={cn(
                "flex flex-col justify-between rounded-xl border p-6 shadow-xs",
                plan.highlighted
                  ? "border-emerald-500 bg-white ring-1 ring-emerald-500/20"
                  : "border-slate-200 bg-white",
              )}
            >
              <div className="space-y-5">
                <div className="space-y-2">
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
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600">
                    {plan.tagline}
                  </p>
                </div>

                <div className="flex items-baseline gap-1">
                  <span className="font-mono text-4xl font-bold tracking-tight text-slate-900 tabular-nums">
                    ${plan.priceDollars}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {plan.priceDollars === 0 ? "forever sandbox" : "/ month"}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px] font-medium">
                  <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-700">
                    {plan.clientsQuotaLabel}
                  </span>
                  <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-700">
                    {plan.pdfQuotaLabel}
                  </span>
                </div>

                <ul className="space-y-2.5 border-t border-slate-100 pt-4">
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
                asChild
                variant={plan.highlighted ? "emerald" : "outline"}
                className="mt-7 w-full"
              >
                <Link href={ctaHref}>
                  {getTierCtaLabel(plan, isAuthenticated)}
                </Link>
              </Button>
            </div>
          ))}
        </div>

        <p className="mt-8 text-center text-xs text-slate-500">
          Billed securely via Stripe. Cancel anytime from your dashboard.{" "}
          <Link
            href="/refunds"
            className="font-medium text-slate-700 underline decoration-slate-300 underline-offset-2 hover:text-emerald-700"
          >
            14-day refund window
          </Link>{" "}
          on first-time paid subscriptions.
        </p>
      </div>
    </section>
  );
}
