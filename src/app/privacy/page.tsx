import type { Metadata } from "next";
import {
  LegalPageShell,
  LegalSection,
} from "@/components/marketing/legal-page-shell";
import { SUPPORT_EMAIL } from "@/components/marketing/site-config";

export const metadata: Metadata = {
  title: "Privacy Policy — UncatFlow & RecCheck",
  description:
    "How UncatFlow & RecCheck protects uploaded statements, avoids bank credential collection, isolates private encrypted storage buckets, and honors deletion requests.",
};

export default function PrivacyPage() {
  return (
    <LegalPageShell
      title="Privacy Policy"
      summary="UncatFlow & RecCheck is built to reconcile bank statements without ever touching your clients' online banking passwords."
      currentPath="/privacy"
    >
      <LegalSection heading="1. Zero Bank Credentials Ever Collected">
        <p>
          <strong>
            We never collect, store, or request online banking usernames,
            passwords, PINs, or Plaid/Yodlee-style bank scraping tokens.
          </strong>{" "}
          All reconciliations operate exclusively on PDF statements or CSV
          exports that you choose to upload directly.
        </p>
      </LegalSection>

      <LegalSection heading="2. Information We Process">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Bookkeeper account data:</strong> Email address, optional
            firm name, default deadline nudge text, and authentication metadata
            managed via Supabase Auth.
          </li>
          <li>
            <strong>Client &amp; batch metadata:</strong> Client names, client
            contact emails, batch titles, deadlines, and extracted transaction
            lines entered or uploaded by the bookkeeper.
          </li>
          <li>
            <strong>Uploaded documents &amp; receipts:</strong> Bank or credit
            card statement PDFs, uncategorized CSV files, client clarification
            notes, and optional receipt images uploaded through Magic Links.
          </li>
          <li>
            <strong>Billing identifiers:</strong> Stripe customer, subscription,
            price, and invoice status identifiers. Payment card numbers are
            processed directly by Stripe and never touch our servers.
          </li>
        </ul>
      </LegalSection>

      <LegalSection heading="3. Private Encrypted Storage & Tenant Isolation">
        <p>
          All uploaded PDF statements (<code>bank-statements</code> bucket) and
          client receipt files (<code>client-receipts</code> bucket) are stored
          in <strong>private, encrypted Supabase Storage buckets</strong>—never
          in public folders.
        </p>
        <p>
          Every database record and storage object is isolated per bookkeeper
          account using PostgreSQL Row Level Security (RLS) and account-scoped
          storage paths (<code>{"{user_id}/{batch_id}/{filename}"}</code>).
          Passwordless client Magic Links grant strictly scoped access only to
          flagged rows for that single expiring batch via validated server RPCs
          and short-lived signed upload URLs.
        </p>
      </LegalSection>

      <LegalSection heading="4. Third-Party Service Providers">
        <p>
          We share only the minimum data necessary with infrastructure
          providers strictly to operate the Service:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Supabase:</strong> Authentication, encrypted PostgreSQL
            database, and private object storage.
          </li>
          <li>
            <strong>Google Gemini API:</strong> Structured extraction of
            transaction rows and header balances from uploaded statement PDFs.
          </li>
          <li>
            <strong>Resend:</strong> Transactional delivery of Magic Link client
            clarification emails.
          </li>
          <li>
            <strong>Stripe:</strong> Flat-rate subscription checkout, invoicing,
            and self-serve billing management.
          </li>
        </ul>
        <p>
          We never sell, rent, or trade bookkeeper or client financial data to
          advertisers or data brokers.
        </p>
      </LegalSection>

      <LegalSection heading="5. Cookies & Essential Sessions">
        <p>
          We use strictly necessary session cookies to keep bookkeepers signed
          in to <code>/dashboard</code>. Clients visiting{" "}
          <code>/portal/[token]</code> do not need accounts or login cookies. We
          do not run third-party advertising trackers.
        </p>
      </LegalSection>

      <LegalSection heading="6. Data Retention & Deletion on Request">
        <p>
          We retain account data, statements, and receipts while your account is
          active so you can review prior batches and export ledgers. You may
          delete individual clients inside the workspace, or request full
          account and stored file deletion (including PDFs, receipts, and
          transaction rows) at any time by emailing{" "}
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="font-medium text-slate-900 underline decoration-slate-300 underline-offset-2 hover:text-emerald-700"
          >
            {SUPPORT_EMAIL}
          </a>{" "}
          from your registered account address. Verified deletion requests are
          completed within 30 days, except where minimal billing logs must be
          retained for tax or legal compliance.
        </p>
      </LegalSection>
    </LegalPageShell>
  );
}
