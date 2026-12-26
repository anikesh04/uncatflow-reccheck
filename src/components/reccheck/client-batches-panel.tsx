"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { deleteBatchAction } from "@/actions/batches";
import { BatchUploadDropzone } from "@/components/reccheck/batch-upload-dropzone";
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
import { formatCents } from "@/lib/reccheck/money";
import { ERR_BILLING_INACTIVE, type Client, type StatementBatch } from "@/types/domain";

interface ClientBatchesPanelProps {
  client: Client;
  batches: StatementBatch[];
  billingRestricted: boolean;
  onQuotaExceeded: (message: string) => void;
  onBillingRestricted: (message: string) => void;
}

export function ClientBatchesPanel({
  client,
  batches,
  billingRestricted,
  onQuotaExceeded,
  onBillingRestricted,
}: ClientBatchesPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleDelete(batch: StatementBatch) {
    if (!window.confirm(`Delete batch "${batch.title}" and all its transactions?`)) {
      return;
    }
    startTransition(async () => {
      const result = await deleteBatchAction(batch.id);
      if (!result.ok) {
        if (result.code === ERR_BILLING_INACTIVE) {
          onBillingRestricted(result.message);
          return;
        }
        toast.error(result.message);
        return;
      }
      toast.success(`Deleted "${batch.title}"`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <BatchUploadDropzone
        clientId={client.id}
        readOnly={billingRestricted}
        onQuotaExceeded={onQuotaExceeded}
        onBillingRestricted={onBillingRestricted}
      />

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Statement Batches ({batches.length})
          </h3>
        </div>

        {batches.length === 0 ? (
          <div className="rounded-md border border-slate-200 bg-slate-50/50 px-4 py-6 text-center text-xs text-slate-500">
            No statement batches uploaded for {client.name} yet.
          </div>
        ) : (
          <div className="overflow-hidden rounded-md border border-slate-200 bg-white">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/80 hover:bg-slate-50/80">
                  <TableHead>Batch</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead className="text-right">Discrepancy</TableHead>
                  <TableHead>Math Gate</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {batches.map((batch) => {
                  const isReconciled = batch.discrepancy_cents === 0;
                  const isPdf = batch.source_type === "pdf_statement";
                  return (
                    <TableRow key={batch.id}>
                      <TableCell className="font-medium text-slate-900">
                        <Link
                          href={`/dashboard/batches/${batch.id}`}
                          className="hover:text-emerald-700 hover:underline"
                        >
                          {batch.title}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-normal">
                          {isPdf ? (
                            <FileText className="h-3 w-3 text-slate-500" />
                          ) : (
                            <FileSpreadsheet className="h-3 w-3 text-slate-500" />
                          )}
                          {isPdf ? `PDF · ${batch.pdf_page_count}p` : "CSV"}
                        </Badge>
                      </TableCell>
                      <TableCell
                        className={`text-right font-mono text-xs tabular-nums ${
                          isReconciled
                            ? "text-emerald-700"
                            : "font-semibold text-red-700"
                        }`}
                      >
                        {formatCents(batch.discrepancy_cents)}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {isReconciled ? (
                            <Badge variant="success">
                              <CheckCircle2 className="h-3 w-3" />
                              RECONCILED
                            </Badge>
                          ) : (
                            <Badge variant="destructive">
                              <AlertTriangle className="h-3 w-3" />
                              EXCEPTION
                            </Badge>
                          )}
                          {batch.status === "awaiting_client" && (
                            <Badge variant="warning">Awaiting Client</Badge>
                          )}
                          {batch.status === "completed" && (
                            <Badge variant="success">Completed</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button asChild variant="outline" size="sm">
                            <Link href={`/dashboard/batches/${batch.id}`}>
                              Open
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            disabled={isPending || billingRestricted}
                            aria-label={`Delete ${batch.title}`}
                            onClick={() => handleDelete(batch)}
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
        )}
      </div>
    </div>
  );
}
