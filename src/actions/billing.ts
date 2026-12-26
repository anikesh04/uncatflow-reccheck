"use server";

import { z } from "zod";
import { requireAuthenticatedSession } from "@/actions/batch-helpers";
import { getAppBaseUrl } from "@/lib/env";
import {
  getStripeClient,
  getStripeMissingConfigMessage,
  getStripePriceIdForPlan,
  getStripeSecretKey,
} from "@/lib/stripe/client";
import type { PaidPlanTier } from "@/lib/stripe/plans";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionResult } from "@/types/domain";

const paidPlanSchema = z.enum(["solo_19", "pro_29"]);

export async function createCheckoutSessionAction(
  plan: PaidPlanTier,
): Promise<ActionResult<{ url: string }>> {
  const parsed = paidPlanSchema.safeParse(plan);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Invalid subscription plan selected.",
    };
  }

  const session = await requireAuthenticatedSession();
  if (!session.ok) return session.result;

  const priceId = getStripePriceIdForPlan(parsed.data);
  if (!getStripeSecretKey() || !priceId) {
    return {
      ok: false,
      code: "CONFIG_ERROR",
      message: getStripeMissingConfigMessage(parsed.data),
    };
  }

  try {
    const [{ data: subRow, error: subError }, { data: profile }] =
      await Promise.all([
        session.supabase
          .from("subscriptions")
          .select("stripe_customer_id")
          .eq("user_id", session.userId)
          .single(),
        session.supabase
          .from("profiles")
          .select("email, firm_name")
          .eq("id", session.userId)
          .single(),
      ]);

    if (subError) {
      return { ok: false, code: "DB_ERROR", message: subError.message };
    }

    const stripe = getStripeClient();
    let customerId = subRow?.stripe_customer_id ?? null;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: profile?.email || undefined,
        name: profile?.firm_name || undefined,
        metadata: { user_id: session.userId },
      });
      customerId = customer.id;

      const admin = createAdminClient();
      const { error: saveErr } = await admin
        .from("subscriptions")
        .update({
          stripe_customer_id: customerId,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", session.userId);

      if (saveErr) {
        return { ok: false, code: "DB_ERROR", message: saveErr.message };
      }
    }

    const baseUrl = getAppBaseUrl();
    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      client_reference_id: session.userId,
      line_items: [{ price: priceId, quantity: 1 }],
      allow_promotion_codes: true,
      metadata: { user_id: session.userId, plan: parsed.data },
      subscription_data: {
        metadata: { user_id: session.userId, plan: parsed.data },
      },
      success_url: `${baseUrl}/dashboard?billing=success`,
      cancel_url: `${baseUrl}/dashboard?billing=canceled`,
    });

    if (!checkoutSession.url) {
      return {
        ok: false,
        code: "CONFIG_ERROR",
        message: "Stripe did not return a checkout URL. Please try again.",
      };
    }

    return { ok: true, data: { url: checkoutSession.url } };
  } catch (err) {
    return {
      ok: false,
      code: "CONFIG_ERROR",
      message:
        err instanceof Error
          ? `Unable to start Stripe Checkout: ${err.message}`
          : "Unable to start Stripe Checkout.",
    };
  }
}

export async function createCustomerPortalAction(): Promise<
  ActionResult<{ url: string }>
> {
  const session = await requireAuthenticatedSession();
  if (!session.ok) return session.result;

  if (!getStripeSecretKey()) {
    return {
      ok: false,
      code: "CONFIG_ERROR",
      message: getStripeMissingConfigMessage(),
    };
  }

  const { data: subRow, error } = await session.supabase
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("user_id", session.userId)
    .single();

  if (error) {
    return { ok: false, code: "DB_ERROR", message: error.message };
  }
  if (!subRow?.stripe_customer_id) {
    return {
      ok: false,
      code: "NOT_FOUND",
      message:
        "No billing profile exists yet. Choose a paid plan first to create a Stripe subscription.",
    };
  }

  try {
    const stripe = getStripeClient();
    const portalSession = await stripe.billingPortal.sessions.create({
      customer: subRow.stripe_customer_id,
      return_url: `${getAppBaseUrl()}/dashboard`,
    });

    return { ok: true, data: { url: portalSession.url } };
  } catch (err) {
    return {
      ok: false,
      code: "CONFIG_ERROR",
      message:
        err instanceof Error
          ? `Unable to open Stripe Billing Portal: ${err.message}`
          : "Unable to open Stripe Billing Portal.",
    };
  }
}
