export const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || "support@uncatflow.com";

export const LEGAL_EFFECTIVE_DATE = "December 26, 2026";

export const NAV_LINKS = [
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Pricing", href: "/#pricing" },
  { label: "FAQ", href: "/#faq" },
] as const;

export const LEGAL_LINKS = [
  { label: "Terms of Service", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Refund & Cancellation", href: "/refunds" },
] as const;

export interface ComparisonRow {
  clients: string;
  perClientRange: string;
  ourPlanLabel: string;
  ourPrice: string;
  monthlySavings: string;
}

export const COMPARISON_ROWS: readonly ComparisonRow[] = [
  {
    clients: "5 clients",
    perClientRange: "$50 – $250 / mo",
    ourPlanLabel: "Solo Bookkeeper",
    ourPrice: "$19 / mo",
    monthlySavings: "Save $31 – $231 (62%–92%)",
  },
  {
    clients: "15 clients",
    perClientRange: "$150 – $750 / mo",
    ourPlanLabel: "Solo Bookkeeper",
    ourPrice: "$19 / mo",
    monthlySavings: "Save $131 – $731 (87%–97%)",
  },
  {
    clients: "30 clients",
    perClientRange: "$300 – $1,500 / mo",
    ourPlanLabel: "Firm Flat-Rate",
    ourPrice: "$29 / mo",
    monthlySavings: "Save $271 – $1,471 (90%–98%)",
  },
];

export interface FaqItem {
  question: string;
  answer: string;
  link?: { label: string; href: string };
}

export const FAQ_ITEMS: readonly FaqItem[] = [
  {
    question: "Do you require bank logins or Plaid-style bank scraping?",
    answer:
      "Never. UncatFlow & RecCheck never asks for online banking credentials, account passwords, or third-party bank feed connections. You upload raw PDF bank or credit card statements (or uncategorized CSV exports), and files are stored in private encrypted buckets isolated to your bookkeeper account.",
    link: { label: "Read our Privacy Policy", href: "/privacy" },
  },
  {
    question: "Do my clients need to create an account, password, or install an app?",
    answer:
      "No. Each batch generates a unique, expiring, token-authenticated Magic Link URL. Clients tap the link on their phone or desktop, see only the flagged transactions you selected, enter a short note, optionally upload a receipt photo, and submit—with zero signup friction.",
  },
  {
    question: "Which accounting software CSV export formats are supported?",
    answer:
      "Once the math gate reads $0.00 variance, you can download deterministic bank import files in three formats: QuickBooks Online Standard 3-Column (Date, Description, Amount), QuickBooks Online 4-Column (Date, Description, Credit, Debit), and Xero Bank Statement Import (*Date, *Amount, Payee, Description, Reference). Client notes and receipt links are embedded cleanly into the memo/description field.",
  },
  {
    question: "How does the Owner's Draw Tax Consequence deadline work?",
    answer:
      "When you send a Magic Link, you set a deadline date. A high-visibility countdown banner reminds the client that unanswered transactions risk being classified as Taxable Owner's Draw / Personal Distribution. After the deadline, you can bulk-apply Owner's Draw to remaining unanswered items in one click.",
  },
  {
    question: "Can I cancel anytime, and do you offer refunds?",
    answer:
      "Yes. You can cancel your subscription anytime directly inside the self-serve Stripe billing portal from your dashboard—no emails or phone calls required. First-time paid subscriptions are also covered by a 14-day refund window. After cancellation, existing batches remain visible in read-only mode, while CSV export pauses until billing is restored.",
    link: { label: "View Refund & Cancellation Policy", href: "/refunds" },
  },
];
