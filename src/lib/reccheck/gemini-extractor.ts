import "server-only";
import { GoogleGenAI } from "@google/genai";
import {
  EXTRACTION_PROMPT,
  STATEMENT_RESPONSE_SCHEMA,
} from "@/lib/reccheck/gemini-schema";
import { normalizeDateString, toCents } from "@/lib/reccheck/money";
import {
  geminiStatementResponseSchema,
  type ParsedStatementResult,
  type ParsedTransactionDraft,
} from "@/lib/reccheck/types";

const PRIMARY_TIMEOUT_MS = 20_000;
const FALLBACK_TIMEOUT_MS = 35_000;
const FALLBACK_MODEL = "gemini-3.5-flash-lite";

function isTransientGeminiError(err: unknown): boolean {
  const message = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  const status =
    typeof err === "object" && err !== null && "status" in err
      ? Number((err as { status?: unknown }).status)
      : NaN;

  return (
    status === 429 ||
    status === 503 ||
    status === 504 ||
    message.includes("unavailable") ||
    message.includes("high demand") ||
    message.includes("resource_exhausted") ||
    message.includes("aborted") ||
    message.includes("timeout")
  );
}

async function generateWithTimeout(
  ai: GoogleGenAI,
  model: string,
  base64Pdf: string,
  timeoutMs: number,
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new Error(`Gemini request timed out after ${timeoutMs / 1000}s.`));
  }, timeoutMs);

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [
        { inlineData: { mimeType: "application/pdf", data: base64Pdf } },
        EXTRACTION_PROMPT,
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: STATEMENT_RESPONSE_SCHEMA,
        temperature: 0,
        abortSignal: controller.signal,
      },
    });
    const text = response.text?.trim();
    if (!text) throw new Error("Gemini returned an empty response for this PDF.");
    return text;
  } finally {
    clearTimeout(timer);
  }
}

export async function extractPdfStatement(
  pdfBytes: Uint8Array,
): Promise<ParsedStatementResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing on the server.");

  const primaryModel = process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash";
  const candidateModels = [primaryModel, FALLBACK_MODEL].filter(
    (m, i, arr) => arr.indexOf(m) === i,
  );
  const ai = new GoogleGenAI({ apiKey });
  const base64Pdf = Buffer.from(pdfBytes).toString("base64");

  let rawText = "";
  let lastError: unknown = null;

  for (let i = 0; i < candidateModels.length; i++) {
    const model = candidateModels[i];
    const timeoutMs = i === 0 ? PRIMARY_TIMEOUT_MS : FALLBACK_TIMEOUT_MS;
    try {
      rawText = await generateWithTimeout(ai, model, base64Pdf, timeoutMs);
      lastError = null;
      break;
    } catch (err) {
      lastError = err;
      const hasNext = i < candidateModels.length - 1;
      if (hasNext && isTransientGeminiError(err)) {
        console.warn(`[RecCheck] ${model} unavailable/timed out; falling back to ${candidateModels[i + 1]}.`);
        continue;
      }
      break;
    }
  }

  if (lastError !== null) {
    if (isTransientGeminiError(lastError)) {
      throw new Error("Gemini extraction is temporarily unavailable due to high demand or timeout. Please try again.");
    }
    throw lastError instanceof Error ? lastError : new Error("Gemini PDF extraction failed.");
  }

  let jsonPayload: unknown;
  try {
    jsonPayload = JSON.parse(rawText);
  } catch {
    throw new Error("Gemini returned invalid JSON during statement extraction.");
  }

  const parsed = geminiStatementResponseSchema.safeParse(jsonPayload);
  if (!parsed.success) {
    const issue = parsed.error.issues[0]?.message ?? "Unknown schema error.";
    throw new Error(`Extracted statement JSON failed validation: ${issue}`);
  }

  const todayFallback = new Date().toISOString().slice(0, 10);
  let totalCreditsCents = 0;
  let totalDebitsCents = 0;

  const transactions: ParsedTransactionDraft[] = parsed.data.transactions.map((row, index) => {
    const normalizedDate = normalizeDateString(row.tx_date);
    const rawCents = toCents(row.amount);
    const hasNegativeRaw = rawCents < 0;
    const amountCents = Math.abs(rawCents);

    if (row.tx_type === "credit") totalCreditsCents += amountCents;
    else totalDebitsCents += amountCents;

    const reasons: string[] = [];
    if (row.anomaly_reason?.trim()) reasons.push(row.anomaly_reason.trim());
    if (hasNegativeRaw) reasons.push("Negative amount normalized; verify debit/credit direction.");
    if (!normalizedDate) reasons.push(`Unrecognized date "${row.tx_date}"; verify manually.`);

    return {
      row_index: index,
      tx_date: normalizedDate ?? todayFallback,
      raw_description: row.raw_description.replace(/\s+/g, " ").trim(),
      clean_payee: null,
      tx_type: row.tx_type,
      amount_cents: amountCents,
      is_math_anomaly: row.is_math_anomaly || hasNegativeRaw || !normalizedDate,
      anomaly_reason: reasons.length > 0 ? reasons.join(" ") : null,
      needs_client_input: false,
    };
  });

  return {
    sourceType: "pdf_statement",
    statementType: parsed.data.statement_type,
    openingBalanceCents: toCents(parsed.data.opening_balance),
    closingBalanceCents: toCents(parsed.data.closing_balance),
    totalCreditsCents,
    totalDebitsCents,
    transactions,
  };
}
