"use server";

import { revalidatePath } from "next/cache";
import { isSupabaseConfigured } from "@/lib/env";
import { assertActiveClientSlotAvailable } from "@/lib/queries/client-quota";
import { createClient } from "@/lib/supabase/server";
import { clientFormSchema } from "@/lib/validation/client";
import type { ActionResult, Client } from "@/types/domain";

type SessionResult =
  | {
      ok: true;
      supabase: Awaited<ReturnType<typeof createClient>>;
      userId: string;
    }
  | { ok: false; result: ActionResult<never> };

async function requireClientSession(): Promise<SessionResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      result: {
        ok: false,
        code: "CONFIG_ERROR",
        message: "Supabase is not configured.",
      },
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      ok: false,
      result: {
        ok: false,
        code: "UNAUTHORIZED",
        message: "Please sign in first.",
      },
    };
  }

  return { ok: true, supabase, userId: user.id };
}

export async function createClientAction(
  input: unknown,
): Promise<ActionResult<Client>> {
  const parsed = clientFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: parsed.error.issues[0]?.message ?? "Invalid client details.",
    };
  }

  const session = await requireClientSession();
  if (!session.ok) return session.result;

  const slotCheck = await assertActiveClientSlotAvailable(
    session.supabase,
    session.userId,
  );
  if (!slotCheck.ok) return slotCheck;

  const { data, error } = await session.supabase
    .from("clients")
    .insert({
      user_id: session.userId,
      name: parsed.data.name,
      contact_email: parsed.data.contact_email,
      default_deadline_day: parsed.data.default_deadline_day,
    })
    .select("*")
    .single();

  if (error || !data) {
    return {
      ok: false,
      code: "DB_ERROR",
      message: error?.message ?? "Failed to create client.",
    };
  }

  revalidatePath("/dashboard");
  return { ok: true, data };
}

export async function updateClientAction(
  clientId: string,
  input: unknown,
): Promise<ActionResult<Client>> {
  const parsed = clientFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: parsed.error.issues[0]?.message ?? "Invalid client details.",
    };
  }

  const session = await requireClientSession();
  if (!session.ok) return session.result;

  const { data, error } = await session.supabase
    .from("clients")
    .update({
      name: parsed.data.name,
      contact_email: parsed.data.contact_email,
      default_deadline_day: parsed.data.default_deadline_day,
      updated_at: new Date().toISOString(),
    })
    .eq("id", clientId)
    .eq("user_id", session.userId)
    .select("*")
    .single();

  if (error || !data) {
    return {
      ok: false,
      code: error?.code === "PGRST116" ? "NOT_FOUND" : "DB_ERROR",
      message: error?.message ?? "Failed to update client.",
    };
  }

  revalidatePath("/dashboard");
  return { ok: true, data };
}

export async function toggleArchiveClientAction(
  clientId: string,
  archive: boolean,
): Promise<ActionResult<Client>> {
  const session = await requireClientSession();
  if (!session.ok) return session.result;

  if (!archive) {
    const slotCheck = await assertActiveClientSlotAvailable(
      session.supabase,
      session.userId,
    );
    if (!slotCheck.ok) return slotCheck;
  }

  const { data, error } = await session.supabase
    .from("clients")
    .update({ is_archived: archive, updated_at: new Date().toISOString() })
    .eq("id", clientId)
    .eq("user_id", session.userId)
    .select("*")
    .single();

  if (error || !data) {
    return {
      ok: false,
      code: "DB_ERROR",
      message: error?.message ?? "Failed to update client status.",
    };
  }

  revalidatePath("/dashboard");
  return { ok: true, data };
}

export async function deleteClientAction(
  clientId: string,
): Promise<ActionResult<{ id: string }>> {
  const session = await requireClientSession();
  if (!session.ok) return session.result;

  const { error } = await session.supabase
    .from("clients")
    .delete()
    .eq("id", clientId)
    .eq("user_id", session.userId);

  if (error) {
    return { ok: false, code: "DB_ERROR", message: error.message };
  }

  revalidatePath("/dashboard");
  return { ok: true, data: { id: clientId } };
}
