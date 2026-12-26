"use client";

import { useState } from "react";
import { BillingStatusBanner } from "@/components/billing/billing-status-banner";
import { UpgradeModal } from "@/components/billing/upgrade-modal";
import { useBillingModal } from "@/components/billing/use-billing-modal";
import { BatchHeader } from "@/components/reccheck/batch-header";
import { ExportCsvMenu } from "@/components/reccheck/export-csv-menu";
import { LedgerTablePanel } from "@/components/reccheck/ledger-table-panel";
import { MathStatusBar } from "@/components/reccheck/math-status-bar";
import {
  WorkbenchViewSwitcher,
  type WorkbenchView,
} from "@/components/reccheck/workbench-view-switcher";
import { MagicLinkActionBar } from "@/components/uncatflow/magic-link-action-bar";
import { MagicLinkModal } from "@/components/uncatflow/magic-link-modal";
import { QaReviewPanel } from "@/components/uncatflow/qa-review-panel";
import { ReceiptPreviewSheet } from "@/components/uncatflow/receipt-preview-sheet";
import { isBillingRestrictedStatus } from "@/lib/stripe/plans";
import { getQaReviewStatus } from "@/lib/uncatflow/review-types";
import {
  ERR_BILLING_INACTIVE,
  type BatchMutationResult,
  type Client,
  type QuotaSummary,
  type StatementBatch,
  type Transaction,
} from "@/types/domain";

interface ReconciliationWorkbenchProps {
  initialBatch: StatementBatch;
  client: Client;
  initialTransactions: Transaction[];
  initialReceiptUrls: Record<string, string>;
  quota: QuotaSummary;
  appBaseUrl: string;
}

export function ReconciliationWorkbench({
  initialBatch,
  client,
  initialTransactions,
  initialReceiptUrls,
  quota,
  appBaseUrl,
}: ReconciliationWorkbenchProps) {
  const billingModal = useBillingModal();
  const billingRestricted = isBillingRestrictedStatus(quota.subscriptionStatus);

  const [batch, setBatch] = useState<StatementBatch>(initialBatch);
  const [transactions, setTransactions] = useState<Transaction[]>(initialTransactions);
  const [receiptUrls, setReceiptUrls] = useState<Record<string, string>>(initialReceiptUrls);
  const [activeView, setActiveView] = useState<WorkbenchView>("ledger");
  const [previewTxId, setPreviewTxId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [onlyAnomalies, setOnlyAnomalies] = useState(false);
  const [magicLinkOpen, setMagicLinkOpen] = useState(false);

  const flaggedRows = transactions.filter((t) => t.needs_client_input);
  const answeredCount = flaggedRows.filter((t) => getQaReviewStatus(t) === "answered").length;
  const pendingCount = flaggedRows.filter((t) => getQaReviewStatus(t) === "pending").length;
  const ownersDrawCount = flaggedRows.filter((t) => getQaReviewStatus(t) === "owners_draw").length;
  const clarifiedCount = flaggedRows.filter((t) => Boolean(t.client_responded_at)).length;
  const previewTx = previewTxId ? (transactions.find((t) => t.id === previewTxId) ?? null) : null;

  function applyTransactionUpdate(updated: Transaction) {
    setTransactions((prev) => {
      const exists = prev.some((row) => row.id === updated.id);
      return exists ? prev.map((row) => (row.id === updated.id ? updated : row)) : [...prev, updated];
    });
  }

  function applyBulkTransactionUpdates(updatedRows: Transaction[]) {
    if (updatedRows.length === 0) return;
    const byId = new Map(updatedRows.map((row) => [row.id, row]));
    setTransactions((prev) => prev.map((row) => byId.get(row.id) ?? row));
  }

  function applyMutation(result: BatchMutationResult) {
    setBatch(result.batch);
    if (result.deletedTransactionId) {
      setTransactions((prev) => prev.filter((row) => row.id !== result.deletedTransactionId));
      if (previewTxId === result.deletedTransactionId) setPreviewTxId(null);
      return;
    }
    if (result.transaction) applyTransactionUpdate(result.transaction);
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <BatchHeader
        batch={batch}
        client={client}
        quota={quota}
        onOpenBilling={() => billingModal.openBilling(null, null)}
      />
      <BillingStatusBanner
        status={quota.subscriptionStatus}
        onManageBilling={() => billingModal.openBilling(ERR_BILLING_INACTIVE)}
      />
      <MathStatusBar batch={batch} readOnly={billingRestricted} onBatchUpdated={setBatch} />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-4 px-4 py-6 lg:px-8">
        <MagicLinkActionBar
          batch={batch}
          flaggedCount={flaggedRows.length}
          clarifiedCount={clarifiedCount}
          readOnly={billingRestricted}
          onOpenModal={() => setMagicLinkOpen(true)}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <WorkbenchViewSwitcher
            activeView={activeView}
            onChange={setActiveView}
            totalRows={transactions.length}
            answeredCount={answeredCount}
            pendingCount={pendingCount}
            ownersDrawCount={ownersDrawCount}
          />
          <ExportCsvMenu
            batch={batch}
            billingRestricted={billingRestricted}
            onBillingRestricted={(msg) => billingModal.openBilling(ERR_BILLING_INACTIVE, msg)}
            onBatchUpdated={setBatch}
          />
        </div>

        {activeView === "ledger" ? (
          <LedgerTablePanel
            batchId={batch.id}
            transactions={transactions}
            onlyAnomalies={onlyAnomalies}
            showAddForm={showAddForm}
            readOnly={billingRestricted}
            onToggleAnomalies={() => setOnlyAnomalies((v) => !v)}
            onToggleAddForm={() => setShowAddForm((open) => !open)}
            onCloseAddForm={() => setShowAddForm(false)}
            onMutated={applyMutation}
          />
        ) : (
          <QaReviewPanel
            batchId={batch.id}
            flaggedRows={flaggedRows}
            receiptUrls={receiptUrls}
            readOnly={billingRestricted}
            onTransactionUpdated={applyTransactionUpdate}
            onBulkTransactionsUpdated={applyBulkTransactionUpdates}
            onPreviewReceipt={setPreviewTxId}
          />
        )}
      </main>

      <MagicLinkModal
        open={magicLinkOpen}
        onOpenChange={setMagicLinkOpen}
        batch={batch}
        client={client}
        flaggedCount={flaggedRows.length}
        appBaseUrl={appBaseUrl}
        onBatchUpdated={setBatch}
      />
      <ReceiptPreviewSheet
        transaction={previewTx}
        signedUrl={previewTx ? (receiptUrls[previewTx.id] ?? null) : null}
        onClose={() => setPreviewTxId(null)}
        onUrlRefreshed={(txId, url) => setReceiptUrls((prev) => ({ ...prev, [txId]: url }))}
      />
      <UpgradeModal
        open={billingModal.open}
        onOpenChange={billingModal.setOpen}
        quota={quota}
        reason={billingModal.reason}
        reasonMessage={billingModal.reasonMessage}
      />
    </div>
  );
}
