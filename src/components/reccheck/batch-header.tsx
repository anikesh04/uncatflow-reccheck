"use client";

import Link from "next/link";
import { ArrowLeft, CheckCircle2, FileSpreadsheet, FileText } from "lucide-react";
import { UsageQuotaPill } from "@/components/dashboard/usage-quota-pill";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Client, QuotaSummary, StatementBatch } from "@/types/domain";

interface BatchHeaderProps {
  batch: StatementBatch;
  client: Client;
  quota: QuotaSummary;
  onOpenBilling: () => void;
}

export function BatchHeader({
  batch,
  client,
  quota,
  onOpenBilling,
}: BatchHeaderProps) {
  const isPdf = batch.source_type === "pdf_statement";

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <Button asChild variant="outline" size="sm">
          <Link href={`/dashboard?client=${client.id}`}>
            <ArrowLeft className="h-3.5 w-3.5" />
            {client.name}
          </Link>
        </Button>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-base font-semibold tracking-tight text-slate-900">
              {batch.title}
            </h1>
            <Badge variant="outline" className="font-normal">
              {isPdf ? (
                <FileText className="h-3 w-3 text-slate-500" />
              ) : (
                <FileSpreadsheet className="h-3 w-3 text-slate-500" />
              )}
              {isPdf
                ? `PDF Statement · ${batch.pdf_page_count} page${batch.pdf_page_count === 1 ? "" : "s"}`
                : "Uncategorized CSV"}
            </Badge>
            {batch.status === "completed" && (
              <Badge variant="success">
                <CheckCircle2 className="h-3 w-3" />
                Completed
              </Badge>
            )}
            {batch.status === "awaiting_client" && (
              <Badge variant="warning">Awaiting Client</Badge>
            )}
          </div>
          <p className="text-xs text-slate-500">
            RecCheck Mathematical Validation Gate · Real-time Supabase ledger
          </p>
        </div>
      </div>

      <UsageQuotaPill quota={quota} onClick={onOpenBilling} />
    </header>
  );
}
