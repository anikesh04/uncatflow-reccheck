import { AlertCircle } from "lucide-react";

export function SupabaseConfigAlert() {
  return (
    <div
      role="alert"
      className="flex gap-2.5 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
      <div className="space-y-1">
        <p className="font-medium">Supabase keys not configured yet</p>
        <p className="leading-relaxed text-amber-800">
          Copy <code className="font-mono">.env.local.example</code> to{" "}
          <code className="font-mono">.env.local</code>, add your Supabase URL
          and keys, and apply the migration SQL from{" "}
          <code className="font-mono">SCHEMA.md</code>.
        </p>
      </div>
    </div>
  );
}
