import "server-only";
import Papa from "papaparse";
import { normalizeDateString, parseCurrencyToCents } from "@/lib/reccheck/money";
import type {
  ParsedStatementResult,
  ParsedTransactionDraft,
} from "@/lib/reccheck/types";

function normalizeHeader(header: string): string {
  return header.replace(/^\uFEFF/, "").replace(/^\*/, "").trim().toLowerCase();
}

function getField(
  row: Record<string, string>,
  aliases: string[],
): string | undefined {
  for (const alias of aliases) {
    if (alias in row && row[alias] !== undefined && row[alias] !== "") {
      return row[alias];
    }
  }
  return undefined;
}

export function parseUncatCsv(csvText: string): ParsedStatementResult {
  const cleanedCsv = csvText.replace(/^\uFEFF/, "").trim();
  if (!cleanedCsv) {
    throw new Error("The uploaded CSV file is empty.");
  }

  const parsed = Papa.parse<Record<string, string>>(cleanedCsv, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: normalizeHeader,
  });

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    throw new Error(`CSV parse error: ${parsed.errors[0].message}`);
  }

  if (parsed.data.length === 0) {
    throw new Error("The CSV file contains no transaction rows.");
  }

  const transactions: ParsedTransactionDraft[] = [];
  let totalCreditsCents = 0;
  let totalDebitsCents = 0;

  parsed.data.forEach((row, index) => {
    const rawDate =
      getField(row, ["date", "tx_date", "transaction date", "posting date"]) ?? "";
    const normalizedDate = normalizeDateString(rawDate);
    if (!normalizedDate) {
      throw new Error(
        `Row ${index + 1} has a missing or invalid date ("${rawDate || "blank"}").`,
      );
    }

    const description =
      getField(row, ["description", "raw_description", "memo", "name"]) ??
      getField(row, ["payee", "vendor"]) ??
      "Uncategorized transaction";
    const payee = getField(row, ["payee", "vendor"]) ?? null;
    const reference = getField(row, ["reference", "ref", "check number"]);
    const fullDescription = reference
      ? `${description.trim()} (Ref: ${reference.trim()})`
      : description.trim();

    const creditVal = parseCurrencyToCents(getField(row, ["credit", "deposits", "deposit"]));
    const debitVal = parseCurrencyToCents(getField(row, ["debit", "withdrawals", "withdrawal"]));
    const amountVal = parseCurrencyToCents(getField(row, ["amount", "tx_amount", "total"]));
    const explicitType = getField(row, ["type", "tx_type"])?.trim().toLowerCase();

    let txType: "debit" | "credit" = "debit";
    let amountCents = 0;

    if (creditVal !== null && Math.abs(creditVal) > 0) {
      txType = "credit";
      amountCents = Math.abs(creditVal);
    } else if (debitVal !== null && Math.abs(debitVal) > 0) {
      txType = "debit";
      amountCents = Math.abs(debitVal);
    } else if (amountVal !== null) {
      if (explicitType === "credit" || explicitType === "deposit") {
        txType = "credit";
        amountCents = Math.abs(amountVal);
      } else if (explicitType === "debit" || explicitType === "expense") {
        txType = "debit";
        amountCents = Math.abs(amountVal);
      } else {
        txType = amountVal >= 0 ? "credit" : "debit";
        amountCents = Math.abs(amountVal);
      }
    } else {
      throw new Error(
        `Row ${index + 1} ("${fullDescription}") is missing a valid Amount, Credit, or Debit value.`,
      );
    }

    if (txType === "credit") {
      totalCreditsCents += amountCents;
    } else {
      totalDebitsCents += amountCents;
    }

    transactions.push({
      row_index: index,
      tx_date: normalizedDate,
      raw_description: fullDescription.slice(0, 500),
      clean_payee: payee ? payee.trim().slice(0, 200) : null,
      tx_type: txType,
      amount_cents: amountCents,
      is_math_anomaly: false,
      anomaly_reason: null,
      needs_client_input: true,
    });
  });

  // Uncategorized CSV exports lack statement opening/closing headers, so set
  // closing = credits - debits to start cleanly in 'draft' (editable in UI).
  return {
    sourceType: "uncat_csv",
    statementType: "csv",
    openingBalanceCents: 0,
    closingBalanceCents: totalCreditsCents - totalDebitsCents,
    totalCreditsCents,
    totalDebitsCents,
    transactions,
  };
}
