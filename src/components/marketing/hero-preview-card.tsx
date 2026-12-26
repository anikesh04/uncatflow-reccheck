import { CheckCircle2, Clock, Paperclip, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const PREVIEW_METRICS = [
  { label: "Opening", value: "$12,450.00", tone: "text-slate-900" },
  { label: "+ Credits", value: "$8,240.00", tone: "text-emerald-700" },
  { label: "− Debits", value: "$4,190.00", tone: "text-slate-900" },
  { label: "Closing", value: "$16,500.00", tone: "text-slate-900" },
] as const;

export function HeroPreviewCard() {
  return (
    <div
      aria-label="Styled preview of RecCheck Math Gate and UncatFlow Owner's Draw countdown"
      className="w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg shadow-slate-900/5"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
          <span className="ml-2 text-xs font-medium text-slate-600">
            RecCheck Workbench
          </span>
        </div>
        <span className="rounded bg-white px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-500 ring-1 ring-slate-200">
          UI Preview
        </span>
      </div>

      <div className="border-b border-emerald-200 bg-emerald-50/90 px-4 py-3">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge variant="success" className="text-[11px] font-semibold">
              <CheckCircle2 className="h-3 w-3" />
              RECONCILED
            </Badge>
            <span className="text-xs font-medium text-emerald-900">
              Math gate passed
            </span>
          </div>
          <span className="font-mono text-xs font-semibold text-emerald-800 tabular-nums">
            Discrepancy: $0.00
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PREVIEW_METRICS.map((metric) => (
            <div
              key={metric.label}
              className="rounded-md border border-emerald-200/80 bg-white px-2.5 py-1.5"
            >
              <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                {metric.label}
              </p>
              <p
                className={`mt-0.5 font-mono text-xs font-semibold tabular-nums ${metric.tone}`}
              >
                {metric.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="divide-y divide-slate-100 px-4 py-1">
        <div className="flex items-start justify-between gap-3 py-3">
          <div className="min-w-0 space-y-1">
            <p className="truncate text-xs font-semibold text-slate-900">
              HOME DEPOT #4102
            </p>
            <p className="text-[11px] text-slate-600">
              &ldquo;Jobsite lumber for Oak St. remodel&rdquo;
            </p>
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <Badge variant="success" className="px-2 py-0 text-[10px]">
                Clarified
              </Badge>
              <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                <Paperclip className="h-2.5 w-2.5" />
                receipt.jpg
              </span>
            </div>
          </div>
          <span className="shrink-0 font-mono text-xs font-semibold text-slate-900 tabular-nums">
            −$248.60
          </span>
        </div>

        <div className="flex items-start justify-between gap-3 py-3">
          <div className="min-w-0 space-y-1">
            <p className="truncate text-xs font-semibold text-slate-900">
              AMZN MKTP*9F2A
            </p>
            <p className="text-[11px] text-slate-500">
              Flagged for client clarification via Magic Link
            </p>
            <Badge variant="warning" className="px-2 py-0 text-[10px]">
              Awaiting Client
            </Badge>
          </div>
          <span className="shrink-0 font-mono text-xs font-semibold text-slate-900 tabular-nums">
            −$84.19
          </span>
        </div>
      </div>

      <div className="border-t border-amber-300 bg-amber-50 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-amber-950">
            <Clock className="h-3.5 w-3.5 shrink-0 text-amber-700" />
            Owner&apos;s Draw Countdown
          </div>
          <span className="rounded border border-amber-300 bg-amber-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-950 tabular-nums">
            3d 14h left
          </span>
        </div>
        <p className="mt-1.5 text-[11px] leading-snug text-amber-900">
          Any row left unanswered by the deadline auto-flags as{" "}
          <span className="font-semibold">
            Taxable Owner&apos;s Draw / Personal Distribution
          </span>
          .
        </p>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-2 text-[11px] text-slate-600">
        <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
          <Sparkles className="h-3 w-3 text-emerald-600" />
          Export ready: QBO 3-col · QBO 4-col · Xero
        </span>
        <span className="font-mono text-[10px] text-slate-500">
          int64 cents
        </span>
      </div>
    </div>
  );
}
