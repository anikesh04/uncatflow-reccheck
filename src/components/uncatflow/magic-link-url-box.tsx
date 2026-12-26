"use client";

import { useState } from "react";
import { AlertTriangle, Check, Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface MagicLinkUrlBoxProps {
  url: string;
  highlighted?: boolean;
  warningMessage?: string | null;
}

export function MagicLinkUrlBox({
  url,
  highlighted = false,
  warningMessage = null,
}: MagicLinkUrlBoxProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Magic Link copied to clipboard.");
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error("Unable to copy automatically — please copy the link manually.");
    }
  }

  return (
    <div
      className={cn(
        "space-y-2.5 rounded-md border p-3 transition-colors",
        highlighted
          ? "border-amber-400 bg-amber-50/90 ring-2 ring-amber-200"
          : "border-slate-200 bg-slate-50",
      )}
    >
      {warningMessage && (
        <div className="flex items-start gap-2 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
          <p>{warningMessage}</p>
        </div>
      )}

      <div className="space-y-1">
        <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
          Client Portal Magic Link
        </p>
        <p
          data-testid="magic-link-url"
          className="break-all rounded border border-slate-200 bg-white px-2.5 py-2 font-mono text-xs text-slate-800"
        >
          {url}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant={highlighted ? "default" : "outline"}
          onClick={() => void handleCopy()}
          className={cn(
            highlighted && "bg-amber-600 text-white hover:bg-amber-700",
          )}
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copy Magic Link
            </>
          )}
        </Button>

        <Button asChild type="button" size="sm" variant="ghost">
          <a href={url} target="_blank" rel="noreferrer">
            Open Portal
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </Button>
      </div>
    </div>
  );
}
