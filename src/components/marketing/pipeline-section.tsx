import { Calculator, Clock3, FileSpreadsheet } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const PIPELINE_STEPS = [
  {
    step: "01",
    label: "Sanitize",
    title: "RecCheck Math Gate",
    icon: Calculator,
    description:
      "Upload PDF bank or credit card statements. Every extracted row is validated in integer cents before export, locking exceptions until column shifts and flipped signs resolve to $0.00.",
    detail: "Opening + Credits − Debits = Closing",
    mono: true,
  },
  {
    step: "02",
    label: "Clarify",
    title: "UncatFlow Magic Link",
    icon: Clock3,
    description:
      "Flag ambiguous rows and send zero-login mobile links paired with an Owner's Draw Tax Consequence deadline so clients reply fast with business notes and receipt photos.",
    detail: "No client accounts, passwords, or app installs",
    mono: false,
  },
  {
    step: "03",
    label: "Export",
    title: "Ledger-Ready CSV Export",
    icon: FileSpreadsheet,
    description:
      "Bulk-apply Owner's Draw to any overdue items in one click, then export deterministic bank import files with client memos and receipt links cleanly embedded.",
    detail: "QBO 3-col · QBO 4-col · Xero Bank Import",
    mono: false,
  },
] as const;

export function PipelineSection() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-20 border-b border-slate-200 bg-slate-50"
    >
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="mx-auto max-w-2xl space-y-3 text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            How It Works
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            One deterministic pipeline from messy PDF to balanced ledger
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            No bloated practice management modules, no fragile bank-feed OAuth
            tokens—just the exact three steps required to close monthly books
            faster.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {PIPELINE_STEPS.map(
            ({ step, label, title, icon: Icon, description, detail, mono }) => (
              <Card
                key={step}
                className="flex flex-col border-slate-200 bg-white shadow-xs"
              >
                <CardHeader className="space-y-4 pb-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-emerald-600">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-400">
                      {step} · {label.toUpperCase()}
                    </span>
                  </div>
                  <CardTitle className="text-base">{title}</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col justify-between gap-4">
                  <p className="text-sm leading-relaxed text-slate-600">
                    {description}
                  </p>
                  <div
                    className={
                      mono
                        ? "rounded-md border border-emerald-200 bg-emerald-50/70 px-3 py-2 font-mono text-[11px] font-medium text-emerald-900"
                        : "rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700"
                    }
                  >
                    {detail}
                  </div>
                </CardContent>
              </Card>
            ),
          )}
        </div>
      </div>
    </section>
  );
}
