"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import {
  assertBatchOwned,
  requireWritableSession,
} from "@/actions/batch-helpers";
import { sendMagicLinkEmail } from "@/lib/email/send-magic-link";
import { getAppBaseUrl } from "@/lib/env";
import {
  sendMagicLinkSchema,
  type MagicLinkDispatchResult,
} from "@/lib/uncatflow/types";
import type { Database } from "@/types/database.types";
import type { ActionResult } from "@/types/domain";

type BatchUpdate = Database["public"]["Tables"]["statement_batches"]["Update"];

const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export async function sendMagicLinkAction(
  input: unknown,
): Promise<ActionResult<MagicLinkDispatchResult>> {
  const parsed = sendMagicLinkSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: parsed.error.issues[0]?.message ?? "Invalid Magic Link settings.",
    };
  }

  const session = await requireWritableSession();
  if (!session.ok) return session.result;

  const existing = await assertBatchOwned(
    session.supabase,
    session.userId,
    parsed.data.batchId,
  );
  if (!existing.ok) return existing;

  const { count: flaggedCount, error: countError } = await session.supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .eq("batch_id", existing.data.id)
    .eq("user_id", session.userId)
    .eq("needs_client_input", true);

  if (countError) {
    return { ok: false, code: "DB_ERROR", message: countError.message };
  }
  if (!flaggedCount || flaggedCount < 1) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message:
        "Flag at least one transaction with 'Needs Client Input' before sending a Magic Link.",
    };
  }

  const deadlineIso = new Date(parsed.data.ownersDrawDeadlineAt).toISOString();
  const patch: BatchUpdate = {
    owners_draw_deadline_at: deadlineIso,
    auto_classify_owners_draw: parsed.data.autoClassifyOwnersDraw,
    status: "awaiting_client",
    updated_at: new Date().toISOString(),
  };

  if (parsed.data.regenerateToken) {
    patch.magic_link_token = randomBytes(24).toString("hex");
  }

  if (parsed.data.extendExpiry || parsed.data.regenerateToken) {
    const minFromNow = Date.now() + FOURTEEN_DAYS_MS;
    const minFromDeadline = Date.parse(deadlineIso) + SEVEN_DAYS_MS;
    patch.magic_link_expires_at = new Date(
      Math.max(minFromNow, minFromDeadline),
    ).toISOString();
  }

  const { data: updatedBatch, error: updateError } = await session.supabase
    .from("statement_batches")
    .update(patch)
    .eq("id", existing.data.id)
    .eq("user_id", session.userId)
    .select("*")
    .single();

  if (updateError || !updatedBatch) {
    return {
      ok: false,
      code: "DB_ERROR",
      message: updateError?.message ?? "Failed to update batch Magic Link.",
    };
  }

  const [clientRes, profileRes] = await Promise.all([
    session.supabase
      .from("clients")
      .select("name, contact_email")
      .eq("id", updatedBatch.client_id)
      .eq("user_id", session.userId)
      .single(),
    session.supabase
      .from("profiles")
      .select("firm_name, default_tax_nudge_text")
      .eq("id", session.userId)
      .single(),
  ]);

  const magicLinkUrl = `${getAppBaseUrl()}/portal/${updatedBatch.magic_link_token}`;

  let emailSent = false;
  let emailWarning: string | null = null;

  if (clientRes.error || !clientRes.data) {
    emailWarning =
      "Batch updated, but client email could not be loaded. Use Copy Magic Link below.";
  } else {
    const emailResult = await sendMagicLinkEmail({
      toEmail: clientRes.data.contact_email,
      clientName: clientRes.data.name,
      firmName: profileRes.data?.firm_name ?? null,
      batchTitle: updatedBatch.title,
      flaggedCount,
      magicLinkUrl,
      ownersDrawDeadlineAt: updatedBatch.owners_draw_deadline_at,
      autoClassifyOwnersDraw: updatedBatch.auto_classify_owners_draw,
      taxNudgeText:
        profileRes.data?.default_tax_nudge_text ??
        "Transactions without a comment by the deadline will be automatically classified as Taxable Owner's Draw / Personal Distribution.",
    });
    emailSent = emailResult.sent;
    emailWarning = emailResult.warning;
  }

  revalidatePath(`/dashboard/batches/${updatedBatch.id}`);
  revalidatePath("/dashboard");

  return {
    ok: true,
    data: { batch: updatedBatch, magicLinkUrl, emailSent, emailWarning },
  };
}
