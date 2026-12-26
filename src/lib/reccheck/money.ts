export function toCents(amount: number): number {
  if (!Number.isFinite(amount)) {
    throw new Error(`Invalid numeric amount: ${String(amount)}`);
  }
  const absCents = Math.round((Math.abs(amount) + Number.EPSILON) * 100);
  return amount < 0 ? -absCents : absCents;
}

/**
 * Parses currency strings like "$1,234.56", "(45.20)", "-12.34", "12.34 CR", "12.34 DB".
 * Returns signed integer cents, or null when empty / non-numeric.
 */
export function parseCurrencyToCents(raw: string | number | null | undefined): number | null {
  if (typeof raw === "number") {
    return Number.isFinite(raw) ? toCents(raw) : null;
  }
  if (raw == null) return null;

  let text = String(raw).trim();
  if (!text || text === "-" || text === "—") return null;

  let isNegative = false;
  if (text.startsWith("(") && text.endsWith(")")) {
    isNegative = true;
    text = text.slice(1, -1).trim();
  }

  const upper = text.toUpperCase();
  if (upper.endsWith("DB") || upper.endsWith("DR")) {
    isNegative = true;
    text = text.slice(0, -2).trim();
  } else if (upper.endsWith("CR")) {
    text = text.slice(0, -2).trim();
  }

  if (text.startsWith("-")) {
    isNegative = true;
    text = text.slice(1).trim();
  } else if (text.startsWith("+")) {
    text = text.slice(1).trim();
  }

  const cleaned = text.replace(/[$,\s£€]/g, "");
  if (!cleaned || !/^\d+(\.\d+)?$/.test(cleaned)) {
    return null;
  }

  const parsed = Number.parseFloat(cleaned);
  if (!Number.isFinite(parsed)) return null;

  const cents = toCents(parsed);
  return isNegative ? -Math.abs(cents) : Math.abs(cents);
}

const USD_FORMATTER = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCents(cents: number): string {
  const normalized = cents === 0 ? 0 : cents;
  return USD_FORMATTER.format(normalized / 100);
}

export function formatCentsForInput(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function normalizeDateString(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }

  const slashMatch = value.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/);
  if (slashMatch) {
    const first = Number.parseInt(slashMatch[1], 10);
    const second = Number.parseInt(slashMatch[2], 10);
    let year = Number.parseInt(slashMatch[3], 10);
    if (year < 100) year += year >= 70 ? 1900 : 2000;

    // Interpret US MM/DD/YYYY unless first segment exceeds 12 (DD/MM/YYYY).
    const month = first > 12 ? second : first;
    const day = first > 12 ? first : second;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  const parsedMs = Date.parse(value);
  if (!Number.isNaN(parsedMs)) {
    const dt = new Date(parsedMs);
    return dt.toISOString().slice(0, 10);
  }

  return null;
}
