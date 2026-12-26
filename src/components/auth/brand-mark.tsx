import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface BrandMarkProps {
  compact?: boolean;
  className?: string;
}

export function BrandMark({ compact = false, className }: BrandMarkProps) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-900 text-white shadow-xs">
        <CheckCircle2 className="h-4 w-4 text-emerald-400" strokeWidth={2.25} />
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="text-sm font-semibold tracking-tight text-slate-900">
            UncatFlow <span className="text-emerald-600">&amp;</span> RecCheck
          </span>
          <span className="mt-0.5 text-[11px] font-medium text-slate-500">
            Bookkeeper Workbench
          </span>
        </div>
      )}
    </div>
  );
}
