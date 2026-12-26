import type { Metadata } from "next";
import Link from "next/link";
import {
  LegalPageShell,
  LegalSection,
} from "@/components/marketing/legal-page-shell";
import { SUPPORT_EMAIL } from "@/components/marketing/site-config";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy — UncatFlow & RecCheck",
  description:
    "14-day refund window for first-time subscriptions, anytime self-serve cancellation via Stripe Customer Portal, and read-only access behavior after cancellation.",
};

export default function RefundsPage() {
  return (
    <LegalPageShell
      title="Refund & Cancellation Policy"
      summary="Straightforward flat-rate billing with a 14-day first-time refund window and anytime self-serve cancellation—no locked annual contracts."
      currentPath="/refunds"
    >
      <LegalSection heading="1. 14-Day Refund Window (First-Time Subscriptions)">
        <p>
          First-time paid subscriptions to <strong>Solo Bookkeeper</strong>{" "}
          ($19/month) or <strong>Firm Flat-Rate</strong> ($29/month) are covered
          by a <strong>14-day refund window</strong> starting on the date of
          your initial paid charge.
        </p>
        <p>
          If the platform is not a fit for your bookkeeping workflow, email{" "}
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="font-medium text-slate-900 underline decoration-slate-300 underline-offset-2 hover:text-emerald-700"
          >
            {SUPPORT_EMAIL}
          </a>{" "}
          within 14 calendar days of your first paid invoice with your account
          email. Approved refunds are issued back to the original payment method
          via Stripe and typically appear within 5–10 business days depending on
          your card issuer.
        </p>
        <p>
          Subsequent monthly renewals are non-refundable once processed, except
          in cases of duplicate billing or verified technical errors on our
          side.
        </p>
      </LegalSection>

      <LegalSection heading="2. Cancel Anytime via Self-Serve Billing Portal">
        <p>
          You can cancel your subscription anytime without contacting support:
        </p>
        <ol className="list-decimal space-y-1.5 pl-5">
          <li>
            Sign in to your account at{" "}
            <Link
              href="/login"
              className="font-medium text-slate-900 underline decoration-slate-300 underline-offset-2 hover:text-emerald-700"
            >
              /login
            </Link>{" "}
            and open your <strong>Dashboard</strong>.
          </li>
          <li>Open the billing / plan management dialog.</li>
          <li>
            Click <strong>Manage Billing</strong> to launch the Stripe Customer
            Portal and select <strong>Cancel plan</strong>.
          </li>
        </ol>
        <p>
          Cancellation stops all future monthly renewals immediately and sends
          an email confirmation.
        </p>
      </LegalSection>

      <LegalSection heading="3. Access Behavior After Cancellation or Past-Due Billing">
        <p>
          When you cancel a paid subscription, you keep full paid access through
          the end of your current paid billing period.
        </p>
        <p>
          Once a subscription transitions to <strong>canceled</strong> or{" "}
          <strong>past due</strong> (for example, after an unresolved failed
          payment):
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            Your existing clients, statement batches, and client clarification
            notes remain intact in <strong>read-only mode</strong> so you never
            lose historical context.
          </li>
          <li>
            New client creation, PDF statement uploads, transaction edits, and{" "}
            <strong>QBO/Xero CSV exports are locked</strong> until billing is
            restored through the Stripe billing portal.
          </li>
          <li>
            If you would like all account data permanently deleted instead of
            keeping read-only access, request deletion per our{" "}
            <Link
              href="/privacy"
              className="font-medium text-slate-900 underline decoration-slate-300 underline-offset-2 hover:text-emerald-700"
            >
              Privacy Policy
            </Link>
            .
          </li>
        </ul>
      </LegalSection>

      <LegalSection heading="4. Plan Changes & Billing Errors">
        <p>
          You can switch between <strong>Solo Bookkeeper ($19/mo)</strong> and{" "}
          <strong>Firm Flat-Rate ($29/mo)</strong> anytime through the Stripe
          Customer Portal. Stripe automatically applies prorations according to
          your billing cycle. If you ever notice an unexpected or duplicate
          charge, please email us before opening a bank dispute so we can
          resolve it quickly.
        </p>
      </LegalSection>
    </LegalPageShell>
  );
}
