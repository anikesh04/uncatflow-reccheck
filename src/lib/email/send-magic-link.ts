import "server-only";
import { Resend } from "resend";
import { formatDeadlineDisplay } from "@/lib/uncatflow/date";

export interface SendMagicLinkParams {
  toEmail: string;
  clientName: string;
  firmName: string | null;
  batchTitle: string;
  flaggedCount: number;
  magicLinkUrl: string;
  ownersDrawDeadlineAt: string;
  autoClassifyOwnersDraw: boolean;
  taxNudgeText: string;
}

export interface SendMagicLinkResult {
  sent: boolean;
  warning: string | null;
  messageId?: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function buildHtmlEmail(params: SendMagicLinkParams, deadlineLabel: string): string {
  const senderLabel = escapeHtml(params.firmName || "Your Bookkeeper");
  const safeClient = escapeHtml(params.clientName);
  const safeTitle = escapeHtml(params.batchTitle);
  const safeUrl = escapeHtml(params.magicLinkUrl);
  const safeDeadline = escapeHtml(deadlineLabel);
  const safeNudge = escapeHtml(params.taxNudgeText);
  const rowWord = params.flaggedCount === 1 ? "transaction needs" : "transactions need";

  const warningBlock = params.autoClassifyOwnersDraw
    ? `<div style="margin:16px 0;padding:12px 14px;border-left:4px solid #d97706;background:#fffbeb;color:#78350f;font-size:13px;line-height:1.45;">
        <strong>Deadline: ${safeDeadline}</strong><br/>${safeNudge}
      </div>`
    : `<p style="margin:16px 0;font-size:13px;color:#475569;">Please respond by <strong>${safeDeadline}</strong>.</p>`;

  return `<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
    <div style="max-width:540px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;padding:28px;">
      <p style="margin:0 0 6px;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;color:#047857;">UncatFlow Client Q&amp;A</p>
      <h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;">${params.flaggedCount} ${rowWord} your quick clarification</h1>
      <p style="margin:0 0 12px;font-size:14px;line-height:1.5;color:#334155;">Hi ${safeClient}, ${senderLabel} flagged ${params.flaggedCount} ${rowWord} a quick note or receipt for <strong>${safeTitle}</strong>. No account or password is required.</p>
      ${warningBlock}
      <div style="margin:24px 0;">
        <a href="${safeUrl}" style="display:inline-block;padding:12px 22px;background:#0f172a;color:#ffffff;text-decoration:none;border-radius:6px;font-size:14px;font-weight:600;">Review &amp; Clarify Transactions</a>
      </div>
      <p style="margin:0;font-size:12px;color:#64748b;word-break:break-all;">Or copy this link into your browser:<br/><a href="${safeUrl}" style="color:#047857;">${safeUrl}</a></p>
    </div>
  </body>
</html>`;
}

function buildTextEmail(params: SendMagicLinkParams, deadlineLabel: string): string {
  const senderLabel = params.firmName || "Your Bookkeeper";
  const rowWord = params.flaggedCount === 1 ? "transaction needs" : "transactions need";
  const nudge = params.autoClassifyOwnersDraw ? `\n${params.taxNudgeText}\n` : "";

  return [
    `Hi ${params.clientName},`,
    "",
    `${senderLabel} flagged ${params.flaggedCount} ${rowWord} clarification for "${params.batchTitle}".`,
    `Deadline: ${deadlineLabel}`,
    nudge,
    "Open your passwordless portal (no login required):",
    params.magicLinkUrl,
  ].join("\n");
}

export async function sendMagicLinkEmail(
  params: SendMagicLinkParams,
): Promise<SendMagicLinkResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return {
      sent: false,
      warning:
        "RESEND_API_KEY is not configured. Copy the Magic Link below and share it with your client directly.",
    };
  }

  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() || "UncatFlow <onboarding@resend.dev>";
  const deadlineLabel = formatDeadlineDisplay(params.ownersDrawDeadlineAt);

  try {
    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from: fromEmail,
      to: [params.toEmail],
      subject: `Action Required: Clarify ${params.flaggedCount} transaction${params.flaggedCount === 1 ? "" : "s"} (${params.batchTitle})`,
      html: buildHtmlEmail(params, deadlineLabel),
      text: buildTextEmail(params, deadlineLabel),
    });

    if (error) {
      return {
        sent: false,
        warning: `Email could not be delivered (${error.message}). The Magic Link is active — use Copy Magic Link below.`,
      };
    }

    return { sent: true, warning: null, messageId: data?.id };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown email error.";
    return {
      sent: false,
      warning: `Email dispatch failed (${message}). The Magic Link is active — use Copy Magic Link below.`,
    };
  }
}
