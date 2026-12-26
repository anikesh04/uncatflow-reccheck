"use client";

import { useState } from "react";
import { CheckCircle2, ShieldCheck } from "lucide-react";
import { BrandMark } from "@/components/auth/brand-mark";
import { OwnersDrawTimer } from "@/components/uncatflow/owners-draw-timer";
import { PortalTransactionCard } from "@/components/uncatflow/portal-transaction-card";
import type {
  MagicLinkPayload,
  MagicLinkTransaction,
} from "@/lib/uncatflow/types";

interface ClientPortalViewProps {
  magicToken: string;
  initialPayload: MagicLinkPayload;
}

export function ClientPortalView({
  magicToken,
  initialPayload,
}: ClientPortalViewProps) {
  const { batch } = initialPayload;
  const [transactions, setTransactions] = useState<MagicLinkTransaction[]>(
    initialPayload.transactions,
  );

  const totalCount = transactions.length;
  const clarifiedCount = transactions.filter((t) =>
    Boolean(t.client_responded_at),
  ).length;
  const progressPct =
    totalCount > 0 ? Math.round((clarifiedCount / totalCount) * 100) : 100;
  const allDone = totalCount > 0 && clarifiedCount === totalCount;

  function handleSubmitted(updated: MagicLinkTransaction) {
    setTransactions((prev) =>
      prev.map((row) => (row.id === updated.id ? updated : row)),
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <OwnersDrawTimer
        deadlineIso={batch.owners_draw_deadline_at}
        autoClassifyOwnersDraw={batch.auto_classify_owners_draw}
        taxNudgeText={batch.default_tax_nudge_text}
      />

      <main className="mx-auto max-w-lg space-y-4 px-4 pt-5">
        <header className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <BrandMark />
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
              <ShieldCheck className="h-3 w-3" />
              No Login Needed
            </span>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-500">
              {batch.firm_name || "Your Bookkeeper"} · {batch.client_name}
            </p>
            <h1 className="text-lg font-semibold leading-tight text-slate-900">
              {batch.title}
            </h1>
          </div>

          {totalCount > 0 && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs font-medium">
                <span
                  data-testid="portal-progress"
                  className={allDone ? "text-emerald-700" : "text-slate-700"}
                >
                  {clarifiedCount} of {totalCount} clarified
                </span>
                <span className="font-mono tabular-nums text-slate-500">
                  {progressPct}%
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}
        </header>

        {allDone && (
          <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>
              All flagged transactions are clarified. You can still update any
              note or upload a receipt below before the deadline.
            </span>
          </div>
        )}

        {totalCount === 0 ? (
          <section className="rounded-xl border border-slate-200 bg-white px-5 py-10 text-center shadow-xs">
            <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-emerald-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              No transactions need input right now
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Your bookkeeper has not flagged any open items in this batch.
            </p>
          </section>
        ) : (
          <section className="space-y-3" aria-label="Transactions needing input">
            {transactions.map((tx, idx) => (
              <PortalTransactionCard
                key={tx.id}
                magicToken={magicToken}
                tx={tx}
                index={idx}
                total={totalCount}
                onSubmitted={handleSubmitted}
              />
            ))}
          </section>
        )}

        <footer className="pt-2 text-center text-[11px] text-slate-400">
          Powered by UncatFlow &amp; RecCheck · Private encrypted submission
        </footer>
      </main>
    </div>
  );
}
