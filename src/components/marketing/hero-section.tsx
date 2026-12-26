import Link from "next/link";
import { ArrowRight, Check, ShieldCheck } from "lucide-react";
import { HeroPreviewCard } from "@/components/marketing/hero-preview-card";
import { Button } from "@/components/ui/button";

interface HeroSectionProps {
  isAuthenticated: boolean;
}

const TRUST_POINTS = [
  "No bank logins or Plaid scraping",
  "Zero client passwords",
  "Integer-cent math verification",
] as const;

export function HeroSection({ isAuthenticated }: HeroSectionProps) {
  return (
    <section className="border-b border-slate-200 bg-white">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-10 lg:px-8">
        <div className="space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            Flat-rate B2B workbench · Sanitize → Clarify → Export
          </div>

          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl lg:text-[2.65rem] lg:leading-[1.12]">
            Sanitize broken bank PDFs and clear uncategorized
            transactions—without per-client software taxes
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-slate-600">
            Move every statement cleanly through one pipeline:{" "}
            <strong className="font-semibold text-slate-900">Sanitize</strong>{" "}
            PDF rows behind a strict integer-cent balance gate,{" "}
            <strong className="font-semibold text-slate-900">Clarify</strong>{" "}
            mystery charges with passwordless Owner&apos;s Draw countdown links,
            and{" "}
            <strong className="font-semibold text-slate-900">Export</strong>{" "}
            balanced QuickBooks Online or Xero CSVs.
          </p>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {isAuthenticated ? (
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link href="/dashboard">
                  Open Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            ) : (
              <Button asChild size="lg" className="w-full sm:w-auto">
                <Link href="/login">
                  Start Free Sandbox — 1 Client Free
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            )}

            <Button
              asChild
              variant="outline"
              size="lg"
              className="w-full sm:w-auto"
            >
              <Link href="/#how-it-works">See How It Works</Link>
            </Button>
          </div>

          <ul className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-xs font-medium text-slate-600">
            {TRUST_POINTS.map((point) => (
              <li key={point} className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                {point}
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-6">
          <HeroPreviewCard />
        </div>
      </div>
    </section>
  );
}
