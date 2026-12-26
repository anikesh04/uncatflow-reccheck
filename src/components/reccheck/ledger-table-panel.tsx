"use client";

import { AlertTriangle, Plus } from "lucide-react";
import { AddTransactionRow } from "@/components/reccheck/add-transaction-row";
import { TransactionRow } from "@/components/reccheck/transaction-row";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { BatchMutationResult, Transaction } from "@/types/domain";

interface LedgerTablePanelProps {
  batchId: string;
  transactions: Transaction[];
  onlyAnomalies: boolean;
  showAddForm: boolean;
  readOnly?: boolean;
  onToggleAnomalies: () => void;
  onToggleAddForm: () => void;
  onCloseAddForm: () => void;
  onMutated: (result: BatchMutationResult) => void;
}

export function LedgerTablePanel({
  batchId,
  transactions,
  onlyAnomalies,
  showAddForm,
  readOnly = false,
  onToggleAnomalies,
  onToggleAddForm,
  onCloseAddForm,
  onMutated,
}: LedgerTablePanelProps) {
  const anomalyCount = transactions.filter((t) => t.is_math_anomaly).length;
  const visibleRows = onlyAnomalies
    ? transactions.filter((t) => t.is_math_anomaly)
    : transactions;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold text-slate-900">
            Transactions ({transactions.length})
          </h2>
          {anomalyCount > 0 && (
            <Badge variant="destructive">
              <AlertTriangle className="h-3 w-3" />
              {anomalyCount} anomal{anomalyCount === 1 ? "y" : "ies"}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          {anomalyCount > 0 && (
            <Button
              type="button"
              variant={onlyAnomalies ? "default" : "outline"}
              size="sm"
              onClick={onToggleAnomalies}
            >
              {onlyAnomalies ? "Show All Rows" : "Filter Anomalies"}
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            disabled={readOnly}
            onClick={onToggleAddForm}
          >
            <Plus className="h-4 w-4" />
            Add Row
          </Button>
        </div>
      </div>

      {showAddForm && !readOnly && (
        <AddTransactionRow
          batchId={batchId}
          onAdded={onMutated}
          onClose={onCloseAddForm}
        />
      )}

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-xs">
        {visibleRows.length === 0 ? (
          <div className="px-6 py-12 text-center text-xs text-slate-500">
            {onlyAnomalies
              ? "All flagged anomalies have been resolved."
              : "No transaction rows yet. Click Add Row to insert a transaction."}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50/80 hover:bg-slate-50/80">
                <TableHead className="w-12 text-center" title="Needs Client Input">
                  Client?
                </TableHead>
                <TableHead className="w-36">Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="w-32">Type (Flip)</TableHead>
                <TableHead className="w-36 text-right">Amount ($)</TableHead>
                <TableHead className="w-12 text-right">
                  <span className="sr-only">Delete</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleRows.map((tx) => (
                <TransactionRow
                  key={tx.id}
                  tx={tx}
                  readOnly={readOnly}
                  onMutated={onMutated}
                />
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
