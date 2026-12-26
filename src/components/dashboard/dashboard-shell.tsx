"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BillingStatusBanner } from "@/components/billing/billing-status-banner";
import { UpgradeModal } from "@/components/billing/upgrade-modal";
import { useBillingModal } from "@/components/billing/use-billing-modal";
import { ClientDeleteDialog } from "@/components/dashboard/client-delete-dialog";
import { ClientFormDialog } from "@/components/dashboard/client-form-dialog";
import { ClientSelectorSidebar } from "@/components/dashboard/client-selector-sidebar";
import { ClientTable } from "@/components/dashboard/client-table";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { SelectedClientCard } from "@/components/dashboard/selected-client-card";
import { isBillingRestrictedStatus } from "@/lib/stripe/plans";
import {
  ERR_BILLING_INACTIVE,
  ERR_CLIENT_LIMIT_REACHED,
  ERR_PDF_QUOTA_EXCEEDED,
  type Client,
  type DashboardContextData,
} from "@/types/domain";

interface DashboardShellProps {
  data: DashboardContextData;
  selectedClientId: string | null;
  billingParam?: string | null;
}

export function DashboardShell({
  data,
  selectedClientId,
  billingParam = null,
}: DashboardShellProps) {
  const router = useRouter();
  const billingModal = useBillingModal();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [deletingClient, setDeletingClient] = useState<Client | null>(null);

  const billingRestricted = isBillingRestrictedStatus(data.quota.subscriptionStatus);
  const selectedClient = data.clients.find((c) => c.id === selectedClientId) ?? null;
  const selectedClientBatches = selectedClient
    ? data.batches.filter((b) => b.client_id === selectedClient.id)
    : [];

  useEffect(() => {
    if (billingParam === "success") {
      toast.success("Subscription updated! Refreshing your plan limits.");
      router.replace(selectedClientId ? `/dashboard?client=${selectedClientId}` : "/dashboard");
      router.refresh();
    } else if (billingParam === "canceled") {
      toast.info("Checkout canceled — your current plan is unchanged.");
      router.replace(selectedClientId ? `/dashboard?client=${selectedClientId}` : "/dashboard");
    }
  }, [billingParam, router, selectedClientId]);

  const openCreateDialog = () => {
    setEditingClient(null);
    setFormOpen(true);
    setMobileMenuOpen(false);
  };

  const openEditDialog = (client: Client) => {
    setEditingClient(client);
    setFormOpen(true);
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <div className="hidden lg:sticky lg:top-0 lg:block lg:h-screen">
        <ClientSelectorSidebar
          profile={data.profile}
          clients={data.clients}
          selectedClientId={selectedClientId}
          onCreateClient={openCreateDialog}
        />
      </div>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <button
            type="button"
            aria-label="Close sidebar overlay"
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-50 h-full">
            <ClientSelectorSidebar
              profile={data.profile}
              clients={data.clients}
              selectedClientId={selectedClientId}
              onCreateClient={openCreateDialog}
              onCloseMobile={() => setMobileMenuOpen(false)}
            />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardHeader
          selectedClient={selectedClient}
          quota={data.quota}
          onOpenMobileSidebar={() => setMobileMenuOpen(true)}
          onCreateClient={openCreateDialog}
          onOpenBilling={() => billingModal.openBilling(null, null)}
        />
        <BillingStatusBanner
          status={data.quota.subscriptionStatus}
          onManageBilling={() => billingModal.openBilling(ERR_BILLING_INACTIVE)}
        />

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 p-4 lg:p-8">
          {selectedClient && (
            <SelectedClientCard
              client={selectedClient}
              batches={selectedClientBatches}
              billingRestricted={billingRestricted}
              onEditClient={openEditDialog}
              onQuotaExceeded={(msg) => billingModal.openBilling(ERR_PDF_QUOTA_EXCEEDED, msg)}
              onBillingRestricted={(msg) => billingModal.openBilling(ERR_BILLING_INACTIVE, msg)}
            />
          )}

          <section className="space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Clients</h2>
              <p className="text-xs text-slate-500">
                Select a client from the sidebar or table to manage statement settings.
              </p>
            </div>
            <ClientTable
              clients={data.clients}
              selectedClientId={selectedClientId}
              onCreateClient={openCreateDialog}
              onEditClient={openEditDialog}
              onDeleteClient={setDeletingClient}
              onClientLimitReached={(msg) => billingModal.openBilling(ERR_CLIENT_LIMIT_REACHED, msg)}
            />
          </section>
        </main>
      </div>

      <ClientFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        client={editingClient}
        onSuccess={(saved) => { router.push(`/dashboard?client=${saved.id}`); router.refresh(); }}
        onClientLimitReached={(msg) => billingModal.openBilling(ERR_CLIENT_LIMIT_REACHED, msg)}
      />
      <ClientDeleteDialog
        client={deletingClient}
        onOpenChange={(open) => { if (!open) setDeletingClient(null); }}
        onDeleted={(deletedId) => { if (selectedClientId === deletedId) router.push("/dashboard"); router.refresh(); }}
      />
      <UpgradeModal
        open={billingModal.open}
        onOpenChange={billingModal.setOpen}
        quota={data.quota}
        reason={billingModal.reason}
        reasonMessage={billingModal.reasonMessage}
      />
    </div>
  );
}
