"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Mail, AlertCircle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import {
  signInWithMagicLinkAction,
  signInWithPasswordAction,
  signUpWithPasswordAction,
} from "@/actions/auth";
import { SupabaseConfigAlert } from "@/components/auth/supabase-config-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type AuthMode = "signin" | "signup" | "magic";

interface LoginFormProps {
  isConfigured: boolean;
  initialError?: string;
}

export function LoginForm({ isConfigured, initialError }: LoginFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    initialError === "auth_callback"
      ? "The sign-in link expired or is invalid. Please request a new one."
      : null,
  );
  const [isPending, startTransition] = useTransition();

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setErrorMessage(null);
    setStatusMessage(null);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    startTransition(async () => {
      if (mode === "magic") {
        const result = await signInWithMagicLinkAction({ email });
        if (!result.ok) {
          setErrorMessage(result.message);
          toast.error(result.message);
          return;
        }
        setStatusMessage(result.data.message);
        toast.success("Magic link sent");
        return;
      }

      if (mode === "signup") {
        const result = await signUpWithPasswordAction({ email, password });
        if (!result.ok) {
          setErrorMessage(result.message);
          toast.error(result.message);
          return;
        }
        setStatusMessage(result.data.message);
        toast.success(result.data.message);
        if (result.data.redirectTo) {
          router.push(result.data.redirectTo);
          router.refresh();
        }
        return;
      }

      const result = await signInWithPasswordAction({ email, password });
      if (!result.ok) {
        setErrorMessage(result.message);
        toast.error(result.message);
        return;
      }
      toast.success("Signed in");
      router.push(result.data.redirectTo);
      router.refresh();
    });
  }

  const tabs: { id: AuthMode; label: string }[] = [
    { id: "signin", label: "Sign in" },
    { id: "signup", label: "Sign up" },
    { id: "magic", label: "Magic link" },
  ];

  return (
    <div className="space-y-5">
      {!isConfigured && <SupabaseConfigAlert />}

      <div className="grid grid-cols-3 gap-1 rounded-md border border-border bg-slate-100 p-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => switchMode(tab.id)}
            className={cn(
              "whitespace-nowrap rounded px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              mode === tab.id
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="auth-email">Work email</Label>
          <Input
            id="auth-email"
            type="email"
            autoComplete="email"
            placeholder="you@bookkeepingfirm.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        {mode !== "magic" && (
          <div className="space-y-1.5">
            <Label htmlFor="auth-password">Password</Label>
            <Input
              id="auth-password"
              type="password"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              placeholder={
                mode === "signup" ? "Minimum 8 characters" : "Enter your password"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        {statusMessage && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800"
          >
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span>{statusMessage}</span>
          </div>
        )}

        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : mode === "magic" ? (
            <Mail className="h-4 w-4" />
          ) : null}
          {mode === "signin"
            ? "Sign in to Workbench"
            : mode === "signup"
              ? "Create Bookkeeper Account"
              : "Send Sign-In Link"}
        </Button>
      </form>
    </div>
  );
}
