import { Calculator, Clock3, FileSpreadsheet, ShieldCheck } from "lucide-react";
import { BrandMark } from "@/components/auth/brand-mark";
import { LoginForm } from "@/components/auth/login-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { isSupabaseConfigured } from "@/lib/env";

interface LoginPageProps {
  searchParams: Promise<{ error?: string }>;
}

const HIGHLIGHTS = [
  {
    icon: Calculator,
    title: "RecCheck Math Gate",
    detail:
      "Every extracted PDF statement must pass Opening + Credits − Debits = Closing in integer cents.",
  },
  {
    icon: Clock3,
    title: "Owner's Draw Countdown",
    detail:
      "Passwordless mobile Magic Links push clients to clarify mystery rows before the tax deadline.",
  },
  {
    icon: FileSpreadsheet,
    title: "Ledger-Ready CSV Export",
    detail:
      "Deterministic QBO (3-col / 4-col) and Xero import files with client memos embedded.",
  },
];

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const configured = isSupabaseConfigured();

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto grid min-h-screen max-w-6xl grid-cols-1 lg:grid-cols-12">
        <section className="hidden flex-col justify-between border-r border-slate-200 bg-white px-12 py-12 lg:col-span-7 lg:flex">
          <BrandMark />

          <div className="max-w-lg space-y-8">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                Flat-rate B2B workbench · Sanitize → Clarify → Export
              </div>
              <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
                Reconcile broken PDF statements and clear uncategorized rows in
                one pipeline.
              </h1>
              <p className="text-sm leading-relaxed text-slate-600">
                Built for freelance bookkeepers and small accounting firms who
                want balanced ledgers without per-client software taxes.
              </p>
            </div>

            <div className="space-y-4">
              {HIGHLIGHTS.map(({ icon: Icon, title, detail }) => (
                <div
                  key={title}
                  className="flex items-start gap-3.5 rounded-lg border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-emerald-600">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-slate-900">{title}</p>
                    <p className="text-xs leading-relaxed text-slate-600">
                      {detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Bookkeeper-only sign in. SMB clients never need accounts or
            passwords — they respond via token-authenticated Magic Links.
          </p>
        </section>

        <section className="flex flex-col items-center justify-center px-6 py-12 lg:col-span-5">
          <div className="w-full max-w-sm space-y-6">
            <div className="flex justify-center lg:hidden">
              <BrandMark />
            </div>

            <Card className="border-slate-200 bg-white shadow-sm">
              <CardHeader className="space-y-1.5">
                <CardTitle className="text-xl">Bookkeeper Sign In</CardTitle>
                <CardDescription>
                  Access your client workspaces, math checks, and Magic Link
                  batches.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <LoginForm
                  isConfigured={configured}
                  initialError={params.error}
                />
              </CardContent>
            </Card>
          </div>
        </section>
      </div>
    </main>
  );
}
