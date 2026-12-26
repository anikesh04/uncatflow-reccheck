"use client";

import { useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteClientAction } from "@/actions/clients";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Client } from "@/types/domain";

interface ClientDeleteDialogProps {
  client: Client | null;
  onOpenChange: (open: boolean) => void;
  onDeleted?: (clientId: string) => void;
}

export function ClientDeleteDialog({
  client,
  onOpenChange,
  onDeleted,
}: ClientDeleteDialogProps) {
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    if (!client) return;
    startTransition(async () => {
      const result = await deleteClientAction(client.id);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success(`Deleted ${client.name}`);
      onOpenChange(false);
      onDeleted?.(client.id);
    });
  }

  return (
    <Dialog open={client !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete Client</DialogTitle>
          <DialogDescription>
            Permanently delete{" "}
            <span className="font-medium text-slate-900">{client?.name}</span>{" "}
            and all associated statement batches and transactions? This cannot
            be undone.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleDelete}
            disabled={isPending}
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
            Delete Permanently
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
