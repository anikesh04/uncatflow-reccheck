"use client";

import { useEffect, useState } from "react";
import { Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { sendMagicLinkAction } from "@/actions/magic-link";
import { MagicLinkOptions } from "@/components/uncatflow/magic-link-options";
import { MagicLinkUrlBox } from "@/components/uncatflow/magic-link-url-box";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  formatDeadlineDisplay,
  toDateTimeLocalValue,
} from "@/lib/uncatflow/date";
import type { Client, StatementBatch } from "@/types/domain";

interface MagicLinkModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  batch: StatementBatch;
  client: Client;
  flaggedCount: number;
  appBaseUrl: string;
  onBatchUpdated: (batch: StatementBatch) => void;
}

export function MagicLinkModal({
  open,
  onOpenChange,
  batch,
  client,
  flaggedCount,
  appBaseUrl,
  onBatchUpdated,
}: MagicLinkModalProps) {
  const [deadlineLocal, setDeadlineLocal] = useState(
    toDateTimeLocalValue(batch.owners_draw_deadline_at),
  );
  const [autoClassify, setAutoClassify] = useState(batch.auto_classify_owners_draw);
  const [regenerateToken, setRegenerateToken] = useState(false);
  const [extendExpiry, setExtendExpiry] = useState(false);
  const [sending, setSending] = useState(false);
  const [magicLinkUrl, setMagicLinkUrl] = useState(
    `${appBaseUrl}/portal/${batch.magic_link_token}`,
  );
  const [emailWarning, setEmailWarning] = useState<string | null>(null);
  const [emailSent, setEmailSent] = useState(false);

  // Only reset modal fields when the dialog transitions from closed -> open
  // or switches to a different batch — never wipe dispatch feedback when the
  // parent refreshes `batch` right after sending.
  useEffect(() => {
    if (open) {
      setDeadlineLocal(toDateTimeLocalValue(batch.owners_draw_deadline_at));
      setAutoClassify(batch.auto_classify_owners_draw);
      setRegenerateToken(false);
      setExtendExpiry(false);
      setMagicLinkUrl(`${appBaseUrl}/portal/${batch.magic_link_token}`);
      setEmailWarning(null);
      setEmailSent(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, batch.id, appBaseUrl]);

  async function handleSend() {
    if (!deadlineLocal) {
      toast.error("Please choose an Owner's Draw deadline.");
      return;
    }
    const parsedDate = new Date(deadlineLocal);
    if (Number.isNaN(parsedDate.getTime())) {
      toast.error("Invalid deadline date or time.");
      return;
    }

    setSending(true);
    const res = await sendMagicLinkAction({
      batchId: batch.id,
      ownersDrawDeadlineAt: parsedDate.toISOString(),
      autoClassifyOwnersDraw: autoClassify,
      regenerateToken,
      extendExpiry,
    });
    setSending(false);

    if (!res.ok) {
      toast.error(res.message);
      return;
    }

    onBatchUpdated(res.data.batch);
    setMagicLinkUrl(res.data.magicLinkUrl);
    setRegenerateToken(false);
    setExtendExpiry(false);

    if (res.data.emailSent) {
      setEmailSent(true);
      setEmailWarning(null);
      toast.success(`Magic Link sent to ${client.contact_email}.`);
    } else {
      setEmailSent(false);
      const warning =
        res.data.emailWarning ??
        "Email could not be delivered. Use Copy Magic Link below.";
      setEmailWarning(warning);
      toast.warning(warning, { duration: 7000 });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Generate &amp; Send Magic Link</DialogTitle>
          <DialogDescription>
            Send <strong>{flaggedCount}</strong> flagged transaction
            {flaggedCount === 1 ? "" : "s"} to <strong>{client.name}</strong> (
            {client.contact_email}) with zero-login portal access.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="owners-draw-deadline">
              Owner&apos;s Draw Deadline
            </Label>
            <Input
              id="owners-draw-deadline"
              type="datetime-local"
              value={deadlineLocal}
              disabled={sending}
              onChange={(e) => setDeadlineLocal(e.target.value)}
            />
            <p className="text-[11px] text-slate-500">
              Current link expires {formatDeadlineDisplay(batch.magic_link_expires_at)}.
            </p>
          </div>

          <MagicLinkOptions
            autoClassify={autoClassify}
            extendExpiry={extendExpiry}
            regenerateToken={regenerateToken}
            disabled={sending}
            onAutoClassifyChange={setAutoClassify}
            onExtendExpiryChange={setExtendExpiry}
            onRegenerateTokenChange={setRegenerateToken}
          />

          <MagicLinkUrlBox
            url={magicLinkUrl}
            highlighted={Boolean(emailWarning)}
            warningMessage={emailWarning}
          />
          {emailSent && (
            <p className="text-xs font-medium text-emerald-700">
              Email dispatched to {client.contact_email}. Batch status is now Awaiting Client.
            </p>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button type="button" disabled={sending || flaggedCount === 0} onClick={() => void handleSend()}>
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Send Magic Link
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
