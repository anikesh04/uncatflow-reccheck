import Link from "next/link";
import { Mail } from "lucide-react";
import { BrandMark } from "@/components/auth/brand-mark";
import {
  LEGAL_LINKS,
  NAV_LINKS,
  SUPPORT_EMAIL,
} from "@/components/marketing/site-config";

export function MarketingFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="space-y-3 md:col-span-5">
            <Link href="/" className="inline-block">
              <BrandMark />
            </Link>
            <p className="max-w-sm text-xs leading-relaxed text-slate-600">
              Flat-rate bank statement sanitization and passwordless client Q&amp;A
              built for freelance bookkeepers and small accounting firms.
            </p>
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 transition-colors hover:text-emerald-700"
            >
              <Mail className="h-3.5 w-3.5 text-emerald-600" />
              {SUPPORT_EMAIL}
            </a>
          </div>

          <div className="space-y-3 md:col-span-3 md:col-start-7">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-900">
              Product
            </p>
            <ul className="space-y-2">
              {NAV_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-xs text-slate-600 transition-colors hover:text-slate-900"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/login"
                  className="text-xs text-slate-600 transition-colors hover:text-slate-900"
                >
                  Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3 md:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-900">
              Legal &amp; Compliance
            </p>
            <ul className="space-y-2">
              {LEGAL_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-xs text-slate-600 transition-colors hover:text-slate-900"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>© {year} UncatFlow &amp; RecCheck. All rights reserved.</p>
          <p>No bank logins collected · Deterministic integer-cent math gate</p>
        </div>
      </div>
    </footer>
  );
}
