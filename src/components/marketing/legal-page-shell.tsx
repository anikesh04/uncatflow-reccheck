import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandMark } from "@/components/auth/brand-mark";
import { MarketingFooter } from "@/components/marketing/marketing-footer";
import {
  LEGAL_EFFECTIVE_DATE,
  LEGAL_LINKS,
  SUPPORT_EMAIL,
} from "@/components/marketing/site-config";
import { Button } from "@/components/ui/button";

interface LegalPageShellProps {
  title: string;
  summary: string;
  currentPath: string;
  children: ReactNode;
}

export function LegalPageShell({
  title,
  summary,
  currentPath,
  children,
}: LegalPageShellProps) {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="shrink-0">
            <BrandMark />
          </Link>

          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/">
                <ArrowLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Back to Home</span>
                <span className="sm:hidden">Home</span>
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/login">Sign In</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <nav
          aria-label="Legal documents"
          className="mb-6 flex flex-wrap gap-2"
        >
          {LEGAL_LINKS.map((item) => {
            const active = item.href === currentPath;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={
                  active
                    ? "rounded-full border border-slate-900 bg-slate-900 px-3 py-1 text-xs font-medium text-white"
                    : "rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 transition-colors hover:border-slate-300 hover:text-slate-900"
                }
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
          <header className="space-y-3 border-b border-slate-200 pb-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
              Effective Date: {LEGAL_EFFECTIVE_DATE}
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              {title}
            </h1>
            <p className="text-sm leading-relaxed text-slate-600">{summary}</p>
          </header>

          <div className="mt-8 space-y-8 text-sm leading-relaxed text-slate-700">
            {children}
          </div>

          <div className="mt-10 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
            Questions about this policy? Contact{" "}
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="font-medium text-slate-900 underline decoration-slate-300 underline-offset-2 hover:text-emerald-700"
            >
              {SUPPORT_EMAIL}
            </a>
            .
          </div>
        </article>
      </main>

      <MarketingFooter />
    </div>
  );
}

interface LegalSectionProps {
  heading: string;
  children: ReactNode;
}

export function LegalSection({ heading, children }: LegalSectionProps) {
  return (
    <section className="space-y-2.5">
      <h2 className="text-base font-semibold tracking-tight text-slate-900">
        {heading}
      </h2>
      <div className="space-y-2.5 text-sm leading-relaxed text-slate-700">
        {children}
      </div>
    </section>
  );
}
