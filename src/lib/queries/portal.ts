import "server-only";
import { z } from "zod";
import { createAnonClient } from "@/lib/supabase/anon";
import type { MagicLinkPayload } from "@/lib/uncatflow/types";

const batchPayloadSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  owners_draw_deadline_at: z.string(),
  auto_classify_owners_draw: z.boolean(),
  magic_link_expires_at: z.string(),
  client_name: z.string(),
  firm_name: z.string().nullable(),
  default_tax_nudge_text: z.string(),
});

const txPayloadSchema = z.object({
  id: z.string().uuid(),
  tx_date: z.string(),
  raw_description: z.string(),
  tx_type: z.enum(["debit", "credit"]),
  amount_cents: z.number(),
  client_note: z.string().nullable(),
  client_category_hint: z.string().nullable(),
  receipt_storage_path: z.string().nullable(),
  client_responded_at: z.string().nullable(),
  auto_classified_owners_draw: z.boolean(),
});

const rpcResponseSchema = z.object({
  batch: batchPayloadSchema,
  transactions: z.array(txPayloadSchema),
});

export type PortalPayloadLookup =
  | { status: "ok"; payload: MagicLinkPayload }
  | { status: "invalid_or_expired" };

/**
 * Fetches client portal data strictly through the SECURITY DEFINER RPC
 * `get_magic_link_payload(p_token)` as the anonymous role.
 */
export async function getMagicLinkPayload(
  token: string,
): Promise<PortalPayloadLookup> {
  const trimmed = token.trim();
  if (trimmed.length < 8 || trimmed.length > 200) {
    return { status: "invalid_or_expired" };
  }

  const supabase = createAnonClient();
  const { data, error } = await supabase.rpc("get_magic_link_payload", {
    p_token: trimmed,
  });

  if (error) {
    if (error.message.includes("INVALID_OR_EXPIRED_MAGIC_LINK")) {
      return { status: "invalid_or_expired" };
    }
    throw new Error(`Failed to load client portal: ${error.message}`);
  }

  const parsed = rpcResponseSchema.safeParse(data);
  if (!parsed.success) {
    throw new Error("Unexpected response shape from get_magic_link_payload.");
  }

  return { status: "ok", payload: parsed.data };
}
