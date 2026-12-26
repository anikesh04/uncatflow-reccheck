"use client";

import { useEffect, useState, useTransition } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { createClientAction, updateClientAction } from "@/actions/clients";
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
import { ERR_CLIENT_LIMIT_REACHED, type Client } from "@/types/domain";

interface ClientFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  client: Client | null;
  onSuccess?: (client: Client) => void;
  onClientLimitReached?: (message: string) => void;
}

export function ClientFormDialog({
  open,
  onOpenChange,
  client,
  onSuccess,
  onClientLimitReached,
}: ClientFormDialogProps) {
  const isEditing = client !== null;
  const [name, setName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [deadlineDay, setDeadlineDay] = useState("25");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [limitReached, setLimitReached] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (open) {
      setName(client?.name ?? "");
      setContactEmail(client?.contact_email ?? "");
      setDeadlineDay(String(client?.default_deadline_day ?? 25));
      setErrorMessage(null);
      setLimitReached(false);
    }
  }, [open, client]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setLimitReached(false);

    const payload = {
      name,
      contact_email: contactEmail,
      default_deadline_day: Number(deadlineDay),
    };

    startTransition(async () => {
      const result = isEditing
        ? await updateClientAction(client.id, payload)
        : await createClientAction(payload);

      if (!result.ok) {
        if (result.code === ERR_CLIENT_LIMIT_REACHED) {
          setLimitReached(true);
          if (onClientLimitReached) {
            onOpenChange(false);
            onClientLimitReached(result.message);
            return;
          }
        }
        setErrorMessage(result.message);
        toast.error(result.message);
        return;
      }

      toast.success(isEditing ? "Client updated" : "Client created");
      onOpenChange(false);
      onSuccess?.(result.data);
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Client" : "New Client"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update this client's contact email and monthly Owner's Draw deadline."
              : "Add an SMB client to organize statement batches and Magic Link Q&A."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="client-name">Client / Business Name</Label>
            <Input
              id="client-name"
              placeholder="Acme Plumbing LLC"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="client-email">Client Contact Email</Label>
            <Input
              id="client-email"
              type="email"
              placeholder="owner@acmeplumbing.com"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="client-deadline-day">
              Default Monthly Deadline Day (1–28)
            </Label>
            <Input
              id="client-deadline-day"
              type="number"
              min={1}
              max={28}
              step={1}
              value={deadlineDay}
              onChange={(e) => setDeadlineDay(e.target.value)}
              className="tabular-nums"
              required
            />
            <p className="text-[11px] text-muted-foreground">
              Used as the default day for the Owner&apos;s Draw tax consequence
              countdown timer.
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className={
                limitReached
                  ? "space-y-1 rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900"
                  : "rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-800"
              }
            >
              <div className="flex items-start gap-2">
                {limitReached && (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                )}
                <div className="space-y-1">
                  {limitReached && (
                    <p className="font-semibold">
                      Client Limit Reached ({ERR_CLIENT_LIMIT_REACHED})
                    </p>
                  )}
                  <p>{errorMessage}</p>
                  {limitReached && (
                    <p className="text-amber-800">
                      Upgrade to Solo ($19/mo for 15 clients) or Firm ($29/mo
                      for unlimited clients) to continue adding clients.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEditing ? "Save Changes" : "Create Client"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
