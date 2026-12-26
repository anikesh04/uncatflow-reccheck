"use client";

import { MailCheck, Send } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDeadlineDisplay } from "@/lib/uncatflow/date";
import type { StatementBatch } from "@/types/domain";

interface MagicLinkActionBarProps {
  batch: StatementBatch;
  flaggedCount: number;
  clarifiedCount: number;
  readOnly?: boolean;
  onOpenModal: () => void;
}

export function MagicLinkActionBar({
  batch,
  flaggedCount,
  clarifiedCount,
  readOnly = false,
  onOpenModal,
}: MagicLinkActionBarProps) {
  const isAwaiting = batch.status === "awaiting_client";
  const canSend = flaggedCount > 0;

  return (
    <section
      aria-label="UncatFlow Magic Link controls"
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-xs"
    >
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-900">
            UncatFlow Client Q&amp;A
          </span>
          <Badge variant={flaggedCount > 0 ? "warning" : "outline"}>
            {flaggedCount} flagged for client
          </Badge>
          {flaggedCount > 0 && (
            <Badge variant={clarifiedCount === flaggedCount ? "success" : "secondary"}>
              {clarifiedCount} of {flaggedCount} clarified
            </Badge>
          )}
          {isAwaiting && (
            <Badge variant="success">
              <MailCheck className="h-3 w-3" />
              Awaiting Client
            </Badge>
          )}
        </div>
        <p className="text-xs text-slate-500">
          {canSend
            ? `Owner's Draw deadline: ${formatDeadlineDisplay(batch.owners_draw_deadline_at)}${batch.auto_classify_owners_draw ? " · Auto-classify enabled" : ""}`
            : "Check \"Needs Client Input\" on at least one row below to generate a Magic Link."}
        </p>
      </div>

      <Button
        type="button"
        size="sm"
        disabled={!canSend || readOnly}
        onClick={onOpenModal}
        className="shrink-0"
      >
        <Send className="h-3.5 w-3.5" />
        Generate &amp; Send Magic Link
      </Button>
    </section>
  );
}
