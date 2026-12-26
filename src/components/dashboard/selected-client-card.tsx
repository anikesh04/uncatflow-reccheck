"use client";

import { CalendarClock, Mail, Pencil } from "lucide-react";
import { ClientBatchesPanel } from "@/components/reccheck/client-batches-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatOrdinalDay } from "@/lib/utils";
import type { Client, StatementBatch } from "@/types/domain";

interface SelectedClientCardProps {
  client: Client;
  batches: StatementBatch[];
  billingRestricted: boolean;
  onEditClient: (client: Client) => void;
  onQuotaExceeded: (message: string) => void;
  onBillingRestricted: (message: string) => void;
}

export function SelectedClientCard({
  client,
  batches,
  billingRestricted,
  onEditClient,
  onQuotaExceeded,
  onBillingRestricted,
}: SelectedClientCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <CardTitle>{client.name}</CardTitle>
            <Badge variant={client.is_archived ? "secondary" : "success"}>
              {client.is_archived ? "Archived" : "Active"}
            </Badge>
          </div>
          <CardDescription className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5" />
              {client.contact_email}
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <CalendarClock className="h-3.5 w-3.5" />
              Default deadline: {formatOrdinalDay(client.default_deadline_day)} of each month
            </span>
          </CardDescription>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onEditClient(client)}
        >
          <Pencil className="h-3.5 w-3.5" />
          Edit Client
        </Button>
      </CardHeader>
      <CardContent>
        <ClientBatchesPanel
          client={client}
          batches={batches}
          billingRestricted={billingRestricted}
          onQuotaExceeded={onQuotaExceeded}
          onBillingRestricted={onBillingRestricted}
        />
      </CardContent>
    </Card>
  );
}
