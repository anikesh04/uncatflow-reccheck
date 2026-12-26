import { Badge } from "@/components/ui/badge";
import { COMPARISON_ROWS } from "@/components/marketing/site-config";

export function ComparisonCallout() {
  return (
    <section className="border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 shadow-xs">
          <div className="grid grid-cols-1 gap-8 p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
            <div className="space-y-4 lg:col-span-5">
              <Badge variant="success">Flat-Rate Advantage</Badge>
              <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                Stop paying a per-client tax every time your practice grows
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                Per-client bookkeeping add-ons commonly bill{" "}
                <strong className="font-semibold text-slate-900">
                  $10–$50 per client every month
                </strong>
                . With UncatFlow &amp; RecCheck, your bill stays flat at{" "}
                <strong className="font-semibold text-slate-900">
                  $19–$29/month
                </strong>{" "}
                whether you reconcile 5 clients or 30+.
              </p>
              <p className="text-xs text-slate-500">
                Representative monthly software cost comparison based on public
                $10–$50/client/month pricing ranges.
              </p>
            </div>

            <div className="lg:col-span-7">
              <div className="hidden overflow-hidden rounded-lg border border-slate-200 bg-white sm:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Practice Size</th>
                      <th className="px-4 py-3">Per-Client Tools</th>
                      <th className="px-4 py-3">Flat-Rate Plan</th>
                      <th className="px-4 py-3 text-right">Est. Savings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {COMPARISON_ROWS.map((row) => (
                      <tr key={row.clients}>
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {row.clients}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600 tabular-nums">
                          {row.perClientRange}
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                            {row.ourPrice}
                          </span>
                          <span className="ml-1.5 text-xs text-slate-500">
                            {row.ourPlanLabel}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                          {row.monthlySavings}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-3 sm:hidden">
                {COMPARISON_ROWS.map((row) => (
                  <div
                    key={row.clients}
                    className="space-y-2 rounded-lg border border-slate-200 bg-white p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-900">
                        {row.clients}
                      </span>
                      <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                        {row.ourPrice}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span>Per-client tools</span>
                      <span className="font-mono tabular-nums">
                        {row.perClientRange}
                      </span>
                    </div>
                    <div className="border-t border-slate-100 pt-2 text-xs font-semibold text-slate-900">
                      {row.monthlySavings}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
