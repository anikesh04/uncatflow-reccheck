"use client";

import { Menu, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UsageQuotaPill } from "@/components/dashboard/usage-quota-pill";
import type { Client, QuotaSummary } from "@/types/domain";

interface DashboardHeaderProps {
  selectedClient: Client | null;
  quota: QuotaSummary;
  onOpenMobileSidebar: () => void;
  onCreateClient: () => void;
  onOpenBilling: () => void;
}

export function DashboardHeader({
  selectedClient,
  quota,
  onOpenMobileSidebar,
  onCreateClient,
  onOpenBilling,
}: DashboardHeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2.5 lg:px-8">
      <div className="flex items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation menu"
          className="lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-base font-semibold tracking-tight text-slate-900">
            {selectedClient ? selectedClient.name : "Client Workspaces"}
          </h1>
          <p className="text-xs text-slate-500">
            {selectedClient
              ? selectedClient.contact_email
              : "Manage clients, monitor PDF quotas, and prepare reconciliation batches."}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <UsageQuotaPill quota={quota} onClick={onOpenBilling} />
        <Button type="button" size="sm" onClick={onCreateClient}>
          <Plus className="h-4 w-4" />
          New Client
        </Button>
      </div>
    </header>
  );
}
