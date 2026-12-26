"use client";

import Link from "next/link";
import { Archive, Building2, LogOut, Plus, X } from "lucide-react";
import { signOutAction } from "@/actions/auth";
import { BrandMark } from "@/components/auth/brand-mark";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn, formatOrdinalDay } from "@/lib/utils";
import type { Client, Profile } from "@/types/domain";

interface ClientSelectorSidebarProps {
  profile: Profile;
  clients: Client[];
  selectedClientId: string | null;
  onCreateClient: () => void;
  onCloseMobile?: () => void;
}

export function ClientSelectorSidebar({
  profile,
  clients,
  selectedClientId,
  onCreateClient,
  onCloseMobile,
}: ClientSelectorSidebarProps) {
  const activeClients = clients.filter((c) => !c.is_archived);
  const archivedClients = clients.filter((c) => c.is_archived);

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
        <BrandMark />
        {onCloseMobile && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="lg:hidden"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      <div className="p-3">
        <Button
          type="button"
          onClick={onCreateClient}
          className="w-full justify-start"
          size="sm"
        >
          <Plus className="h-4 w-4" />
          New Client
        </Button>
      </div>

      <nav
        className="flex-1 space-y-4 overflow-y-auto px-3 pb-4"
        aria-label="Client selector"
      >
        <div className="space-y-1">
          <Link
            href="/dashboard"
            onClick={onCloseMobile}
            className={cn(
              "flex items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium transition-colors",
              !selectedClientId
                ? "bg-slate-100 text-slate-900"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
            )}
          >
            <Building2 className="h-3.5 w-3.5" />
            All Clients ({activeClients.length})
          </Link>
        </div>

        <div className="space-y-1">
          <p className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Active Clients
          </p>
          {activeClients.length === 0 ? (
            <p className="px-2.5 py-2 text-xs text-slate-500">
              No active clients yet. Add your first client to start a batch.
            </p>
          ) : (
            activeClients.map((client) => {
              const isSelected = selectedClientId === client.id;
              return (
                <Link
                  key={client.id}
                  href={`/dashboard?client=${client.id}`}
                  onClick={onCloseMobile}
                  className={cn(
                    "block rounded-md px-2.5 py-2 transition-colors",
                    isSelected
                      ? "bg-emerald-50 text-emerald-950 ring-1 ring-emerald-200"
                      : "text-slate-700 hover:bg-slate-50",
                  )}
                >
                  <p className="truncate text-sm font-medium">{client.name}</p>
                  <p className="truncate text-[11px] text-slate-500">
                    Due {formatOrdinalDay(client.default_deadline_day)} monthly
                  </p>
                </Link>
              );
            })
          )}
        </div>

        {archivedClients.length > 0 && (
          <div className="space-y-1">
            <p className="flex items-center gap-1 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <Archive className="h-3 w-3" />
              Archived
            </p>
            {archivedClients.map((client) => (
              <Link
                key={client.id}
                href={`/dashboard?client=${client.id}`}
                onClick={onCloseMobile}
                className={cn(
                  "block rounded-md px-2.5 py-1.5 text-xs transition-colors",
                  selectedClientId === client.id
                    ? "bg-slate-100 font-medium text-slate-900"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-700",
                )}
              >
                <span className="truncate">{client.name}</span>
              </Link>
            ))}
          </div>
        )}
      </nav>

      <Separator />

      <div className="space-y-2.5 p-3">
        <div className="px-1">
          <p className="truncate text-xs font-medium text-slate-900">
            {profile.firm_name || "Bookkeeper Account"}
          </p>
          <p className="truncate text-[11px] text-slate-500">{profile.email}</p>
        </div>
        <form action={signOutAction}>
          <Button
            type="submit"
            variant="outline"
            size="sm"
            className="w-full justify-start text-slate-600"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </Button>
        </form>
      </div>
    </aside>
  );
}
