import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";
import { getStripeClient, getStripeWebhookSecret } from "@/lib/stripe/client";
import {
  processStripeWebhookEvent,
  recordWebhookEventOnce,
  removeFailedWebhookEvent,
} from "@/lib/stripe/webhook-sync";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json(
      {
        error: "MISSING_STRIPE_SIGNATURE",
        message: "Missing stripe-signature header.",
      },
      { status: 400 },
    );
  }

  const webhookSecret = getStripeWebhookSecret();
  if (!webhookSecret) {
    return NextResponse.json(
      {
        error: "STRIPE_WEBHOOK_NOT_CONFIGURED",
        message: "STRIPE_WEBHOOK_SECRET is missing or not configured.",
      },
      { status: 500 },
    );
  }

  const rawBody = await request.text();
  let event: Stripe.Event;
  let stripe: Stripe;

  try {
    stripe = getStripeClient();
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Invalid Stripe webhook signature.";
    return NextResponse.json(
      { error: "INVALID_STRIPE_SIGNATURE", message },
      { status: 400 },
    );
  }

  const admin = createAdminClient();
  let insertState: "inserted" | "duplicate";

  try {
    insertState = await recordWebhookEventOnce(admin, event);
  } catch (err) {
    return NextResponse.json(
      {
        error: "WEBHOOK_LOG_ERROR",
        message: err instanceof Error ? err.message : "Failed to log webhook.",
      },
      { status: 500 },
    );
  }

  if (insertState === "duplicate") {
    return NextResponse.json(
      { received: true, duplicate: true },
      { status: 200 },
    );
  }

  try {
    await processStripeWebhookEvent(admin, stripe, event);
    return NextResponse.json({ received: true }, { status: 200 });
  } catch (err) {
    // Allow Stripe retries to re-process if syncing downstream tables failed.
    await removeFailedWebhookEvent(admin, event.id);
    return NextResponse.json(
      {
        error: "WEBHOOK_PROCESSING_ERROR",
        message:
          err instanceof Error
            ? err.message
            : "Failed to process Stripe webhook event.",
      },
      { status: 500 },
    );
  }
}
