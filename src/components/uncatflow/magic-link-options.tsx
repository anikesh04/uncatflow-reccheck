"use client";

interface MagicLinkOptionsProps {
  autoClassify: boolean;
  extendExpiry: boolean;
  regenerateToken: boolean;
  disabled: boolean;
  onAutoClassifyChange: (checked: boolean) => void;
  onExtendExpiryChange: (checked: boolean) => void;
  onRegenerateTokenChange: (checked: boolean) => void;
}

export function MagicLinkOptions({
  autoClassify,
  extendExpiry,
  regenerateToken,
  disabled,
  onAutoClassifyChange,
  onExtendExpiryChange,
  onRegenerateTokenChange,
}: MagicLinkOptionsProps) {
  return (
    <div className="space-y-2.5 rounded-md border border-slate-200 bg-slate-50/70 p-3 text-xs">
      <label className="flex cursor-pointer items-start gap-2.5">
        <input
          type="checkbox"
          checked={autoClassify}
          disabled={disabled}
          onChange={(e) => onAutoClassifyChange(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-amber-600"
        />
        <span>
          <span className="font-medium text-slate-900">
            Auto-classify unanswered items as Owner&apos;s Draw
          </span>
          <span className="block text-slate-500">
            Displays the Tax Consequence countdown warning in the email and client portal.
          </span>
        </span>
      </label>

      <label className="flex cursor-pointer items-center gap-2.5">
        <input
          type="checkbox"
          checked={extendExpiry}
          disabled={disabled || regenerateToken}
          onChange={(e) => onExtendExpiryChange(e.target.checked)}
          className="h-4 w-4 accent-slate-900"
        />
        <span className="text-slate-700">
          Extend Magic Link expiry (+14 days / deadline + 7 days)
        </span>
      </label>

      <label className="flex cursor-pointer items-center gap-2.5">
        <input
          type="checkbox"
          checked={regenerateToken}
          disabled={disabled}
          onChange={(e) => onRegenerateTokenChange(e.target.checked)}
          className="h-4 w-4 accent-slate-900"
        />
        <span className="text-slate-700">
          Regenerate Magic Link token (invalidates previous link)
        </span>
      </label>
    </div>
  );
}
