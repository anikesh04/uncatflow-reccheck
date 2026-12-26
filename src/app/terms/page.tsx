import type { Metadata } from "next";
import Link from "next/link";
import {
  LegalPageShell,
  LegalSection,
} from "@/components/marketing/legal-page-shell";
import { SUPPORT_EMAIL } from "@/components/marketing/site-config";

export const metadata: Metadata = {
  title: "Terms of Service — UncatFlow & RecCheck",
  description:
    "Subscription terms, acceptable use, accounting responsibility, and cancellation rules for UncatFlow & RecCheck.",
};

export default function TermsPage() {
  return (
    <LegalPageShell
      title="Terms of Service"
      summary="These Terms govern your access to and use of the UncatFlow & RecCheck software-as-a-service platform for freelance bookkeepers and small accounting firms."
      currentPath="/terms"
    >
      <LegalSection heading="1. Acceptance & Eligibility">
        <p>
          By creating an account or using UncatFlow &amp; RecCheck (the
          &ldquo;Service&rdquo;), you agree to these Terms of Service. The
          Service is offered strictly as a B2B tool for authorized bookkeepers,
          accountants, and business personnel acting on behalf of a business or
          client engagement.
        </p>
      </LegalSection>

      <LegalSection heading="2. Subscription Plans & Billing">
        <p>
          The Service offers three tiers: <strong>Free Trial (Sandbox)</strong>{" "}
          ($0, up to 1 active client and 5 lifetime PDF pages),{" "}
          <strong>Solo Bookkeeper</strong> ($19/month, up to 15 active clients
          and 50 PDF pages/month), and <strong>Firm Flat-Rate</strong>{" "}
          ($29/month, unlimited active clients and 250 PDF pages/month).
        </p>
        <p>
          Paid subscriptions renew automatically each month through Stripe until
          canceled. Applicable taxes may be added where required by law.
          Document page counts are calculated server-side prior to processing
          and deducted against your plan quota.
        </p>
      </LegalSection>

      <LegalSection heading="3. Acceptable Use">
        <p>You agree not to use the Service to:</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            Upload financial statements, receipts, or client email addresses
            without proper authorization from the account holder.
          </li>
          <li>
            Send spam, abusive messages, or deceptive links through the Magic
            Link client notification workflow.
          </li>
          <li>
            Attempt to reverse engineer, bypass usage quotas, probe security
            boundaries, or disrupt the platform or other accounts.
          </li>
          <li>
            Use the Service for any unlawful, fraudulent, or infringing purpose.
          </li>
        </ul>
      </LegalSection>

      <LegalSection heading="4. Bookkeeper Responsibility & No Tax Advice">
        <p>
          UncatFlow &amp; RecCheck provides deterministic mathematical balance
          checks, structured statement extraction assistance, client Q&amp;A
          collection, and CSV export formatting.{" "}
          <strong>
            The Service does not provide tax, legal, audit, or CPA advice.
          </strong>
        </p>
        <p>
          Because automated PDF extraction and client-supplied notes can contain
          errors, you remain solely responsible for reviewing reconciled totals,
          verifying transaction coding (including any automated or bulk
          &ldquo;Owner&apos;s Draw / Personal Distribution&rdquo; assignments),
          and approving final imports into QuickBooks Online, Xero, or tax
          filings.
        </p>
      </LegalSection>

      <LegalSection heading="5. Data Ownership & Security">
        <p>
          You retain all rights to the statements, transaction data, client
          notes, and receipt images uploaded through your account. You grant us
          a limited license to store and process that content solely to operate
          the Service. Handling of personal data is described in our{" "}
          <Link
            href="/privacy"
            className="font-medium text-slate-900 underline decoration-slate-300 underline-offset-2 hover:text-emerald-700"
          >
            Privacy Policy
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection heading="6. Cancellation & Non-Payment">
        <p>
          You may cancel your paid subscription at any time via the self-serve
          billing portal inside your dashboard. Refund eligibility and
          post-cancellation access behavior—including read-only access and
          paused CSV exports when a subscription is canceled or past due—are
          detailed in our{" "}
          <Link
            href="/refunds"
            className="font-medium text-slate-900 underline decoration-slate-300 underline-offset-2 hover:text-emerald-700"
          >
            Refund &amp; Cancellation Policy
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection heading="7. Disclaimers & Limitation of Liability">
        <p>
          The Service is provided &ldquo;as is&rdquo; and &ldquo;as
          available&rdquo; without warranties of uninterrupted availability or
          merchantability. To the maximum extent permitted by law, UncatFlow
          &amp; RecCheck&apos;s aggregate liability arising out of the Service
          shall not exceed the total subscription fees paid by you during the
          three (3) months preceding the claim.
        </p>
      </LegalSection>

      <LegalSection heading="8. Changes & Contact">
        <p>
          We may update these Terms from time to time and will post the revised
          effective date on this page. Continued use after changes take effect
          constitutes acceptance. For legal notices or questions, email{" "}
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="font-medium text-slate-900 underline decoration-slate-300 underline-offset-2 hover:text-emerald-700"
          >
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </LegalSection>
    </LegalPageShell>
  );
}
