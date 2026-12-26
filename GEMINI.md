\# GEMINI.md — Google Antigravity Workspace Rules for UncatFlow \& RecCheck



\## 1. Project Overview

\*\*UncatFlow \& RecCheck\*\* is a flat-rate ($19–$29/mo) B2B Micro-SaaS for freelance bookkeepers that unifies a deterministic PDF bank statement mathematical sanitizer (\*\*RecCheck\*\*) with a passwordless client Q\&A portal featuring an automated "Owner's Draw Tax Consequence Timer" (\*\*UncatFlow\*\*).

\- Reference `@PRD.md` for strict MVP scope, anti-goals, paywall triggers, and the 5 Agent Manager tasks.

\- Reference `@SCHEMA.md` for the authoritative PostgreSQL schema, integer-cent math columns, RLS policies, and Magic Link RPCs.



\## 2. Tech Stack, Libraries \& Folder Structure

\- \*\*Framework\*\*: Next.js 15+ (App Router), React 19, TypeScript (`strict: true`), Tailwind CSS, `shadcn/ui`.

\- \*\*Backend \& Auth\*\*: Supabase (`@supabase/ssr`, PostgreSQL, RLS, Supabase Storage).

\- \*\*PDF, AI \& CSV Libraries\*\*:

&#x20; - `@google/genai` (`process.env.GEMINI_MODEL || 'gemini-3.8-flash'` with `responseSchema` for structured PDF transaction extraction).

&#x20; - `pdf-lib` (Use strictly for server-side PDF page counting before quota checks; NEVER install `pdf-parse`).

&#x20; - `papaparse` (For ingesting QBO/Xero CSVs and generating deterministic 3-col/4-col QBO and Xero exports).

\- \*\*Payments \& Email\*\*: Stripe (Checkout, Customer Portal, Webhooks), Resend (Transactional Magic Links).

\- \*\*Standard Layout\*\*:

&#x20; - `src/app/(auth)/login/` — Bookkeeper authentication pages

&#x20; - `src/app/(dashboard)/dashboard/` — Protected bookkeeper workspace \& batch workbench

&#x20; - `src/app/portal/\[token]/` — Public, passwordless mobile client Q\&A portal

&#x20; - `src/app/api/webhooks/stripe/` — Stripe webhook route handler (raw body signature check)

&#x20; - `src/actions/` — Next.js Server Actions (batches, transactions, billing)

&#x20; - `src/components/ui/` — shadcn/ui primitives

&#x20; - `src/components/reccheck/` — Math status bar, inline anomaly editor, upload dropzone

&#x20; - `src/components/uncatflow/` — Magic link modal, client portal cards, Owner's Draw timer

&#x20; - `src/lib/supabase/` — server.ts, client.ts, admin.ts (service role for webhooks/signed URLs)

&#x20; - `src/lib/reccheck/` — PDF/CSV parser, integer-cent math validator

&#x20; - `src/lib/export/` — QBO (3/4-col) \& Xero deterministic CSV generators

&#x20; - `src/lib/stripe/` — Stripe SDK client \& quota helpers

&#x20; - `src/types/` — database.types.ts \& domain interfaces



\## 3. Terminal Commands

\- \*\*Dev Server\*\*: `npm run dev`

\- \*\*Type-Check\*\*: `npx tsc --noEmit`

\- \*\*Lint\*\*: `npm run lint`

\- \*\*Production Build\*\*: `npm run build`



\## 4. Strict Terminal, Coding \& Verification Rules

1\. \*\*Immediate Type-Checking\*\*: Always run `npx tsc --noEmit` after creating or modifying any TypeScript file to catch and resolve type errors immediately.

2\. \*\*No Mock or Hardcoded Data\*\*: Never use mock, dummy, or hardcoded data in API routes, Server Actions, or UI components unless explicitly requested. Always query real Supabase tables or RPCs.

3\. \*\*200-Line Modularity Ceiling\*\*: Keep all components, actions, and utility modules strictly modular and \*\*under 200 lines per file\*\*. Extract sub-components or helpers before crossing 200 lines.

4\. \*\*Schema Single Source of Truth\*\*: Never modify database tables, columns, triggers, or RLS policies without updating `@SCHEMA.md` and `src/types/database.types.ts` first.

5\. \*\*Antigravity Browser Verification \& Artifacts\*\*: Use Antigravity's built-in browser verification to test every UI change on `localhost:3000` (including desktop workbench and mobile `/portal/\[token]` views) and generate screenshot Artifacts before marking any UI task complete.

6\. \*\*Integer-Cent Accounting \& Credit Card Normalization\*\*: Store and compute all currency values in integer cents (`BIGINT` / `Math.round(val \* 100)`). Because `@SCHEMA.md` calculates `discrepancy\_cents` as `(opening + credits - debits) - closing`, normalize credit card statements during extraction so balance-increasing rows map to `credit` and balance-decreasing rows map to `debit` (or invert liability opening/closing signs).

7\. \*\*Storage Path RLS Convention \& Server Secrets\*\*: Prefix all Supabase Storage object paths in `bank-statements` and `client-receipts` with `${user\_id}/${batch\_id}/${filename}` so bookkeeper RLS folder checks succeed. Generate client receipt signed upload URLs on the server via `admin.ts` after verifying `magic\_link\_token`.

