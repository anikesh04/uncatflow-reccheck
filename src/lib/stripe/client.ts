import "server-only";
import Stripe from "stripe";
import type { PaidPlanTier } from "@/lib/stripe/plans";
import type { StripePriceMap } from "@/lib/stripe/webhook-mapper";

function readEnvValue(name: string): string | null {
  const raw = process.env[name]?.trim();
  if (!raw) return null;
  const lower = raw.toLowerCase();
  if (
    lower.includes("your_stripe") ||
    lower.includes("your_solo") ||
    lower.includes("your_pro") ||
    lower.includes("your-stripe") ||
    lower.includes("placeholder") ||
    lower.includes("changeme")
  ) {
    return null;
  }
  return raw;
}

export function getStripeSecretKey(): string | null {
  const key = readEnvValue("STRIPE_SECRET_KEY");
  if (!key || !key.startsWith("sk_")) return null;
  return key;
}

export function getStripeWebhookSecret(): string | null {
  const secret = readEnvValue("STRIPE_WEBHOOK_SECRET");
  if (!secret || !secret.startsWith("whsec_")) return null;
  return secret;
}

export function getStripePriceMap(): StripePriceMap {
  const solo = readEnvValue("STRIPE_PRICE_SOLO_19");
  const pro = readEnvValue("STRIPE_PRICE_PRO_29");
  return {
    solo_19: solo && solo.startsWith("price_") ? solo : null,
    pro_29: pro && pro.startsWith("price_") ? pro : null,
  };
}

export function getStripePriceIdForPlan(plan: PaidPlanTier): string | null {
  return getStripePriceMap()[plan] ?? null;
}

export function isStripeCheckoutConfigured(plan: PaidPlanTier): boolean {
  return Boolean(getStripeSecretKey() && getStripePriceIdForPlan(plan));
}

export function getStripeClient(): Stripe {
  const secretKey = getStripeSecretKey();
  if (!secretKey) {
    throw new Error(
      "Stripe is not configured. Set a valid STRIPE_SECRET_KEY in your environment.",
    );
  }
  return new Stripe(secretKey, {
    appInfo: { name: "UncatFlow & RecCheck" },
  });
}

export function getStripeMissingConfigMessage(plan?: PaidPlanTier): string {
  const missing: string[] = [];
  if (!getStripeSecretKey()) missing.push("STRIPE_SECRET_KEY");
  if (plan === "solo_19" && !getStripePriceIdForPlan("solo_19")) {
    missing.push("STRIPE_PRICE_SOLO_19");
  }
  if (plan === "pro_29" && !getStripePriceIdForPlan("pro_29")) {
    missing.push("STRIPE_PRICE_PRO_29");
  }
  return `Stripe billing is not configured yet (missing ${missing.join(" and ") || "Stripe credentials"}). Add your Stripe keys to .env.local to enable live checkout.`;
}
