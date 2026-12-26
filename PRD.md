\# Product Requirements Document (PRD): UncatFlow \& RecCheck



\## 1. The Core Transformation



Freelance bookkeepers and small accounting firms lose hours every week manually fixing broken PDF-to-CSV bank statement conversions (where column shifts and dropped negative signs break reconciliation math) and chasing unresponsive clients via spreadsheets or cropped screenshots to clarify "Uncategorized Expense" rows—while incumbents like Double (formerly Keeper), Dext, and QuickBooks Online gouge them with $10–$50/client/month fees or $239+/month minimums. \*\*UncatFlow \& RecCheck\*\* is a flat-rate ($19–$29/month) web application that ingests raw bank statement PDFs or QBO/Xero uncategorized CSVs, runs a deterministic mathematical balance gate to isolate OCR row errors before import, and dispatches passwordless mobile Magic Links with an automated \*\*"Owner's Draw Tax Consequence Timer"\*\* that compels clients to categorize mystery transactions in one tap, outputting a 100% balanced, ledger-ready CSV.



\---



\## 2. Strict MVP Scope (The "One Feature" Rule)



To prevent scope creep, v1 executes a single, unified linear pipeline (\*\*Sanitize -> Clarify -> Export\*\*):



1\. \*\*Authentication \& Client Setup (`Login`)\*\*:

&#x20;  \* Bookkeeper signs in via Supabase Auth (Email/Password or Magic Link) and selects or creates a `Client` profile (Name, Client Email, Default Monthly Deadline Day, e.g., the 25th).

2\. \*\*Batch Ingestion (`Input`)\*\*:

&#x20;  \* Bookkeeper creates a new `Statement Batch` for a client by dragging and dropping either:

&#x20;    \* \*\*Path A (RecCheck)\*\*: A multi-page PDF bank or credit card statement.

&#x20;    \* \*\*Path B (UncatFlow Direct)\*\*: A raw QBO/Xero "Uncategorized Expense / Ask My Accountant" CSV export.

3\. \*\*Mathematical Validation \& Magic-Link Dispatch (`Processing`)\*\*:

&#x20;  \* \*\*Step 3A — The RecCheck Math Gate (For PDFs)\*\*: A Server Action parses the PDF via structured LLM/OCR extraction to capture the header `Opening Balance`, `Closing Balance`, and individual transaction lines (`Date`, `Description`, `Credits`, `Debits`). The system immediately evaluates the strict accounting identity:

&#x20;    `Opening Balance + Sum(Credits) - Sum(Debits) = Closing Balance`

&#x20;    If the variance `discrepancy\_cents != 0`, the batch is locked in `math\_exception` status, highlighting rows with suspected dropped negative signs, wrapped multi-line descriptions, or column shifts in a red inline editor until the bookkeeper resolves the discrepancy to `$0.00`.

&#x20;  \* \*\*Step 3B — The UncatFlow Magic Link \& Tax Consequence Timer\*\*: From the mathematically verified transaction table, the bookkeeper toggles `needs\_client\_input = true` on ambiguous rows, sets the \*\*Owner's Draw Deadline Date\*\*, and clicks \*\*"Send Client Magic Link"\*\*.

&#x20;  \* \*\*Step 3C — Passwordless Client Portal (`/portal/\[token]`)\*\*: The client receives an email with a token-authenticated URL requiring zero login or app install. At the top of their mobile screen sits a high-urgency countdown banner:

&#x20;    > \*"Action Required: Any transaction left unclarified by \[Deadline Date] will be automatically classified as Taxable Owner's Draw / Personal Distribution."\*

&#x20;  \* The client taps each row, enters a brief business purpose/vendor note, optionally snaps/uploads a receipt photo, and submits. Any row unanswered after the deadline can be bulk-flipped by the bookkeeper to `Owner's Draw / Personal Distribution` in one click.

4\. \*\*Ledger-Ready Export (`Output`)\*\*:

&#x20;  \* Once math variance is `$0.00` and client responses are reviewed (or defaulted to Owner's Draw), the bookkeeper clicks \*\*"Export Reconciled CSV"\*\*, generating a clean, strictly formatted QuickBooks Online (3-column or 4-column) or Xero import file with client memos and receipt URLs appended to the description/memo field.



\---



\## 3. Explicit Anti-Goals (Out of Scope for v1)



Antigravity Agents must \*\*strictly refuse\*\* to build or scaffold the following features in v1:



\* \*\*NO Direct QBO or Xero OAuth 2.0 API Sync\*\*: Intuit and Xero OAuth app reviews, token refresh queues, and ledger schema variations add weeks of fragility. v1 is strictly \*\*PDF/CSV-In -> Sanitized CSV-Out\*\*.

\* \*\*NO Multi-User Firm RBAC or Team Workspaces\*\*: One bookkeeper account owns their clients and batches directly (`auth.uid() = user\_id`).

\* \*\*NO Native SMS / Twilio Integration\*\*: All Magic Link dispatches and deadline reminders in v1 use transactional email (Resend) plus a "Copy Magic Link to Clipboard" button for manual texting/Slack.

\* \*\*NO Client Password Accounts\*\*: Clients \*never\* sign up, create passwords, or see a dashboard. They only access `/portal/\[token]`.

\* \*\*NO Automated Bank Feed Scraping (Plaid/Yodlee/Finicity)\*\*: We do not connect to banks.

\* \*\*NO Dark Mode, Analytics Charts, Practice Management Tasks, Time Tracking, or Client Invoicing\*\*.



\---



\## 4. Monetization Trigger \& Pricing Tiers



Payment processing is handled via \*\*Stripe Checkout \& Customer Portal\*\* using flat-rate subscriptions that undercut per-client incumbents by 88%–96%:



| Tier | Price | Client Limit | PDF Sanitizer Quota | Magic Link Q\&A |

| :--- | :--- | :--- | :--- | :--- |

| \*\*Free Trial (Sandbox)\*\* | $0 | Max \*\*1 Active Client\*\* | \*\*5 PDF Pages\*\* (Lifetime) | Unlimited rows for 1 client |

| \*\*Solo Bookkeeper\*\* | \*\*$19 / month\*\* | Up to \*\*15 Active Clients\*\* | \*\*50 PDF Pages / month\*\* | Unlimited Magic Links |

| \*\*Firm Flat-Rate\*\* | \*\*$29 / month\*\* | \*\*Unlimited Clients\*\* | \*\*250 PDF Pages / month\*\* | Unlimited Magic Links |



\### Exact Paywall Boundaries:



1\. \*\*Client Creation Gate\*\*: Attempting to create a 2nd client on the `free` plan (or 16th client on `solo\_19`) blocks the Server Action with `ERR\_CLIENT\_LIMIT\_REACHED` and opens the Stripe Upgrade Modal.

2\. \*\*PDF Page Quota Gate\*\*: Before parsing an uploaded PDF, the server counts the PDF pages via `pdf-lib` and checks `usage\_credits.pdf\_pages\_used + upload\_pages <= usage\_credits.pdf\_pages\_limit`. If exceeded, the upload is rejected and prompts an immediate plan upgrade.

3\. \*\*CSV Export Gate\*\*: If a subscription transitions to `past\_due` or `canceled`, existing batches become read-only and CSV export is locked until billing is restored.



\---



\## 5. Step-by-Step Implementation Phases (For Antigravity Agent Manager)



\### Task 1: Foundation, Supabase Auth, Database Schema \& Layout Shell

\* Initialize Next.js 15+ (App Router), TypeScript (`strict: true`), Tailwind CSS, and `shadcn/ui` primitives (`Button`, `Input`, `Table`, `Badge`, `Dialog`, `Card`, `Toast`).

\* Configure Supabase SSR client (`@supabase/ssr`) with cookie-based session middleware protecting `/dashboard/\*` while keeping `/portal/\[token]` and `/api/webhooks/stripe` public.

\* Apply `@SCHEMA.md` migrations in Supabase and generate TypeScript types (`src/types/database.types.ts`).

\* Build the Bookkeeper Dashboard shell: Client Selector sidebar, Usage Quota pill (`PDF Pages Used: X/Y`, `Clients: X/Y`), and CRUD modals for managing Clients.

\* \*\*Antigravity Verification\*\*: Launch localhost browser verification, test login/client creation flow, and capture screenshot Artifacts of the dashboard shell.



\### Task 2: RecCheck — PDF/CSV Ingestion \& The Mathematical Validation Gate

\* Build the Batch Upload Dropzone supporting `.pdf` bank statements and `.csv` uncategorized exports, storing raw files in the private `bank-statements` Supabase Storage bucket under `${user\_id}/${batch\_id}/${filename}`.

\* Implement the server-side PDF Extraction \& Math Engine (`src/lib/reccheck/parser.ts`):

&#x20; \* Extract `opening\_balance\_cents`, `closing\_balance\_cents`, and transaction rows using `@google/genai` (`gemini-2.5-flash`) structured JSON schema extraction.

&#x20; \* Perform all currency calculations in integer cents (`Math.round(amount \* 100)`) so floating-point errors never occur.

&#x20; \* Rely on `@SCHEMA.md` generated column `discrepancy\_cents = (opening\_balance\_cents + total\_credits\_cents - total\_debits\_cents) - closing\_balance\_cents`.

\* Build the \*\*RecCheck Reconciliation Workbench UI\*\*:

&#x20; \* Display a sticky top Math Status Bar showing Opening Balance, `+Credits`, `-Debits`, Expected Closing, Actual Closing, and Discrepancy Variance (Green `RECONCILED` badge when `discrepancy\_cents === 0`, Red `EXCEPTION` banner when `discrepancy\_cents !== 0`).

&#x20; \* Allow inline editing of `tx\_date`, `raw\_description`, `tx\_type` (`credit` vs. `debit` sign flip button), and `amount\_cents`, plus row delete/add, recalculating totals in real time.

\* \*\*Antigravity Verification\*\*: Verify in browser that editing a row amount or flipping debit/credit updates the sticky Math Status Bar to `RECONCILED` (`$0.00` variance) and generate a screenshot Artifact.



\### Task 3: UncatFlow — Magic Link Dispatch \& "Owner's Draw" Countdown Portal

\* Add the \*\*"Needs Client Input"\*\* checkbox column to the transaction workbench and a \*\*"Generate \& Send Magic Link"\*\* action bar where the bookkeeper selects the `owners\_draw\_deadline\_at` date and toggles `auto\_classify\_owners\_draw`.

\* Build the transactional email dispatch via Resend (`src/lib/email/send-magic-link.ts`) and a 1-click "Copy Magic Link" fallback.

\* Build the public, mobile-first Client Portal at `src/app/portal/\[token]/page.tsx`:

&#x20; \* Fetch batch metadata and flagged transactions exclusively via Supabase `SECURITY DEFINER` RPCs (`get\_magic\_link\_payload` and `submit\_client\_transaction\_response`) to guarantee strict tenant isolation without requiring client login.

&#x20; \* Render the sticky red/amber \*\*"Tax Consequence Nudge"\*\* countdown banner showing days/hours remaining before unanswered items convert to \*Taxable Owner's Draw / Personal Distribution\*.

&#x20; \* Allow clients to type a note, select a simple category hint, upload a receipt image (via signed Storage upload URL to `client-receipts` prefixed with `${user\_id}/${batch\_id}/`), and submit responses row-by-row.

\* \*\*Antigravity Verification\*\*: Open `/portal/\[token]` in the Antigravity browser using mobile viewport emulation, submit a transaction note, and capture screenshot Artifacts.



\### Task 4: Bookkeeper Review, Auto-Owner's Draw Sweep \& QBO/Xero CSV Export

\* Build the Bookkeeper Q\&A Review View showing real-time client answers and receipt image thumbnails in a slide-over previewer.

\* Implement the \*\*"Apply Owner's Draw Consequence"\*\* Server Action: with one click, all unanswered rows where `needs\_client\_input = true` and `client\_responded\_at IS NULL` are updated to `final\_category = 'Owner''s Draw / Personal Distribution'` and `auto\_classified\_owners\_draw = true`.

\* Build the deterministic CSV Exporter (`src/lib/export/csv-generator.ts`) supporting:

&#x20; \* \*\*QuickBooks Online Standard 3-Column (`Date`, `Description`, `Amount`) \& 4-Column (`Date`, `Description`, `Credit`, `Debit`)\*\* formats.

&#x20; \* \*\*Xero Bank Statement Import (`\*Date`, `\*Amount`, `Payee`, `Description`, `Reference`)\*\* format, automatically embedding client notes and category tags into the memo/description column.

\* \*\*Antigravity Verification\*\*: Verify the Owner's Draw bulk sweep and CSV download in browser and generate a completion Artifact.



\### Task 5: Stripe Billing, Quota Enforcement \& Production Hardening

\* Integrate Stripe Checkout (`solo\_19` at $19/mo, `pro\_29` at $29/mo) and Stripe Customer Portal via Server Actions.

\* Build the idempotent Stripe Webhook Route Handler (`src/app/api/webhooks/stripe/route.ts`) logging every event in `public.webhook\_events` and syncing `public.subscriptions` and `public.usage\_credits`.

\* Wire hard server-side paywall guards into Client Creation, PDF Upload, and CSV Export actions.

\* Run full end-to-end type verification (`npx tsc --noEmit`), production build checks (`npm run build`), and final Antigravity browser verification of the upgrade paywall modal.

