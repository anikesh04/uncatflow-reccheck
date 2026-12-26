"use client";

import { useTransition } from "react";
import Link from "next/link";
import { Archive, ArchiveRestore, Pencil, Plus, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { toggleArchiveClientAction } from "@/actions/clients";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatOrdinalDay } from "@/lib/utils";
import { ERR_CLIENT_LIMIT_REACHED, type Client } from "@/types/domain";

interface ClientTableProps {
  clients: Client[];
  selectedClientId: string | null;
  onCreateClient: () => void;
  onEditClient: (client: Client) => void;
  onDeleteClient: (client: Client) => void;
  onClientLimitReached?: (message: string) => void;
}

export function ClientTable({
  clients,
  selectedClientId,
  onCreateClient,
  onEditClient,
  onDeleteClient,
  onClientLimitReached,
}: ClientTableProps) {
  const [isPending, startTransition] = useTransition();

  function handleArchiveToggle(client: Client) {
    startTransition(async () => {
      const nextArchiveState = !client.is_archived;
      const result = await toggleArchiveClientAction(
        client.id,
        nextArchiveState,
      );
      if (!result.ok) {
        if (result.code === ERR_CLIENT_LIMIT_REACHED && onClientLimitReached) {
          onClientLimitReached(result.message);
          return;
        }
        toast.error(result.message);
        return;
      }
      toast.success(
        nextArchiveState
          ? `Archived ${client.name}`
          : `Restored ${client.name}`,
      );
    });
  }

  if (clients.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
          <Users className="h-5 w-5" />
        </div>
        <h3 className="text-sm font-semibold text-slate-900">No clients yet</h3>
        <p className="mt-1 max-w-sm text-xs text-slate-500">
          Create your first SMB client profile to set their monthly deadline day
          and prepare statement reconciliation batches.
        </p>
        <Button onClick={onCreateClient} size="sm" className="mt-4">
          <Plus className="h-4 w-4" />
          Add Your First Client
        </Button>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
      <Table>
        <TableHeader>
          <TableRow className="bg-slate-50/80 hover:bg-slate-50/80">
            <TableHead>Client Name</TableHead>
            <TableHead>Contact Email</TableHead>
            <TableHead>Default Deadline</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {clients.map((client) => {
            const isSelected = selectedClientId === client.id;
            return (
              <TableRow
                key={client.id}
                data-state={isSelected ? "selected" : undefined}
              >
                <TableCell className="font-medium text-slate-900">
                  <Link
                    href={`/dashboard?client=${client.id}`}
                    className="hover:text-emerald-700 hover:underline"
                  >
                    {client.name}
                  </Link>
                </TableCell>
                <TableCell className="text-slate-600">
                  {client.contact_email}
                </TableCell>
                <TableCell className="tabular-nums text-slate-700">
                  {formatOrdinalDay(client.default_deadline_day)} of month
                </TableCell>
                <TableCell>
                  {client.is_archived ? (
                    <Badge variant="secondary">Archived</Badge>
                  ) : (
                    <Badge variant="success">Active</Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <div className="inline-flex items-center justify-end gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => onEditClient(client)}
                      aria-label={`Edit ${client.name}`}
                      disabled={isPending}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => handleArchiveToggle(client)}
                      aria-label={
                        client.is_archived
                          ? `Restore ${client.name}`
                          : `Archive ${client.name}`
                      }
                      disabled={isPending}
                    >
                      {client.is_archived ? (
                        <ArchiveRestore className="h-3.5 w-3.5" />
                      ) : (
                        <Archive className="h-3.5 w-3.5" />
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => onDeleteClient(client)}
                      aria-label={`Delete ${client.name}`}
                      disabled={isPending}
                      className="text-slate-500 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
