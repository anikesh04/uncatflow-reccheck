"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAppBaseUrl, isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { magicLinkSchema, passwordAuthSchema } from "@/lib/validation/auth";
import type { ActionResult } from "@/types/domain";

export async function signInWithPasswordAction(
  input: unknown,
): Promise<ActionResult<{ redirectTo: string }>> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      code: "CONFIG_ERROR",
      message:
        "Supabase environment variables are not configured. Copy .env.local.example to .env.local and add your keys.",
    };
  }

  const parsed = passwordAuthSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: parsed.error.issues[0]?.message ?? "Invalid sign-in details.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return {
      ok: false,
      code: "UNAUTHORIZED",
      message: error.message,
    };
  }

  revalidatePath("/", "layout");
  return { ok: true, data: { redirectTo: "/dashboard" } };
}

export async function signUpWithPasswordAction(
  input: unknown,
): Promise<ActionResult<{ message: string; redirectTo: string | null }>> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      code: "CONFIG_ERROR",
      message:
        "Supabase environment variables are not configured. Copy .env.local.example to .env.local and add your keys.",
    };
  }

  const parsed = passwordAuthSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: parsed.error.issues[0]?.message ?? "Invalid account details.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${getAppBaseUrl()}/auth/callback?next=/dashboard`,
    },
  });

  if (error) {
    return {
      ok: false,
      code: "DB_ERROR",
      message: error.message,
    };
  }

  if (data.session) {
    revalidatePath("/", "layout");
    return {
      ok: true,
      data: {
        message: "Account created. Redirecting to your workspace…",
        redirectTo: "/dashboard",
      },
    };
  }

  return {
    ok: true,
    data: {
      message: "Check your email to confirm your account before signing in.",
      redirectTo: null,
    },
  };
}

export async function signInWithMagicLinkAction(
  input: unknown,
): Promise<ActionResult<{ message: string }>> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      code: "CONFIG_ERROR",
      message:
        "Supabase environment variables are not configured. Copy .env.local.example to .env.local and add your keys.",
    };
  }

  const parsed = magicLinkSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: parsed.error.issues[0]?.message ?? "Enter a valid email address.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: {
      emailRedirectTo: `${getAppBaseUrl()}/auth/callback?next=/dashboard`,
    },
  });

  if (error) {
    return {
      ok: false,
      code: "DB_ERROR",
      message: error.message,
    };
  }

  return {
    ok: true,
    data: {
      message: `Sign-in link sent to ${parsed.data.email}. Check your inbox.`,
    },
  };
}

export async function signOutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  revalidatePath("/", "layout");
  redirect("/login");
}
