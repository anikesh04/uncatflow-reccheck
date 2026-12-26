import type { Metadata } from "next";
import { ComparisonCallout } from "@/components/marketing/comparison-callout";
import { FaqSection } from "@/components/marketing/faq-section";
import { HeroSection } from "@/components/marketing/hero-section";
import { MarketingFooter } from "@/components/marketing/marketing-footer";
import { MarketingNavbar } from "@/components/marketing/marketing-navbar";
import { PipelineSection } from "@/components/marketing/pipeline-section";
import { PricingSection } from "@/components/marketing/pricing-section";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "UncatFlow & RecCheck — Flat-Rate Bookkeeper Reconciliation & Client Q&A",
  description:
    "Sanitize broken bank statement PDFs behind an integer-cent math gate, clear uncategorized rows with Owner's Draw countdown Magic Links, and export balanced QBO or Xero CSVs.",
};

async function getIsAuthenticated(): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    return false;
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return Boolean(user);
  } catch {
    return false;
  }
}

export default async function HomePage() {
  const isAuthenticated = await getIsAuthenticated();

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-slate-50">
      <MarketingNavbar isAuthenticated={isAuthenticated} />
      <main className="flex-1">
        <HeroSection isAuthenticated={isAuthenticated} />
        <PipelineSection />
        <ComparisonCallout />
        <PricingSection isAuthenticated={isAuthenticated} />
        <FaqSection />
      </main>
      <MarketingFooter />
    </div>
  );
}
