import { CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatCents } from "@/lib/reccheck/money";
import { formatTxDate } from "@/lib/uncatflow/date";
import type { MagicLinkTransaction } from "@/lib/uncatflow/types";
import { cn } from "@/lib/utils";

interface PortalTxHeaderProps {
  tx: MagicLinkTransaction;
  index: number;
  total: number;
  isClarified: boolean;
}

export function PortalTxHeader({
  tx,
  index,
  total,
  isClarified,
}: PortalTxHeaderProps) {
  return (
    <div className="mb-3 flex items-start justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-slate-500">
            Item {index + 1} of {total} · {formatTxDate(tx.tx_date)}
          </span>
          {isClarified ? (
            <Badge variant="success" className="px-2 py-0 text-[11px]">
              <CheckCircle2 className="h-3 w-3" />
              Clarified
            </Badge>
          ) : tx.auto_classified_owners_draw ? (
            <Badge variant="destructive" className="px-2 py-0 text-[11px]">
              Owner&apos;s Draw
            </Badge>
          ) : (
            <Badge variant="warning" className="px-2 py-0 text-[11px]">
              Needs Input
            </Badge>
          )}
        </div>
        <h3 className="break-words text-sm font-semibold leading-snug text-slate-900">
          {tx.raw_description}
        </h3>
      </div>

      <div className="shrink-0 text-right">
        <p
          className={cn(
            "font-mono text-sm font-bold tabular-nums",
            tx.tx_type === "credit" ? "text-emerald-700" : "text-slate-900",
          )}
        >
          {tx.tx_type === "credit" ? "+" : "−"}
          {formatCents(tx.amount_cents)}
        </p>
        <p className="text-[11px] uppercase tracking-wide text-slate-500">
          {tx.tx_type}
        </p>
      </div>
    </div>
  );
}
