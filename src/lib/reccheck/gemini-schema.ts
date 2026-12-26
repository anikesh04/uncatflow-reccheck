import { Type, type Schema } from "@google/genai";

export const STATEMENT_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    statement_type: {
      type: Type.STRING,
      enum: ["bank", "credit_card"],
      description:
        "Use 'bank' for checking/savings statements and 'credit_card' for credit card/liability statements.",
      nullable: false,
    },
    opening_balance: {
      type: Type.NUMBER,
      description:
        "Statement beginning/previous balance as a signed decimal number.",
      nullable: false,
    },
    closing_balance: {
      type: Type.NUMBER,
      description:
        "Statement ending/new balance as a signed decimal number.",
      nullable: false,
    },
    transactions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          tx_date: {
            type: Type.STRING,
            description: "Transaction date formatted as YYYY-MM-DD.",
            nullable: false,
          },
          raw_description: {
            type: Type.STRING,
            description: "Full single-line merchant or transaction description.",
            nullable: false,
          },
          tx_type: {
            type: Type.STRING,
            enum: ["debit", "credit"],
            description:
              "For bank statements: deposits/credits='credit', withdrawals/charges='debit'. For credit_card statements: charges/purchases/fees that INCREASE the balance owed='credit', payments/refunds that DECREASE the balance owed='debit'.",
            nullable: false,
          },
          amount: {
            type: Type.NUMBER,
            description: "Positive absolute transaction amount in dollars.",
            nullable: false,
          },
          is_math_anomaly: {
            type: Type.BOOLEAN,
            description:
              "True if OCR/layout looked ambiguous (wrapped line, unclear sign, blurry digit, possible column shift).",
            nullable: false,
          },
          anomaly_reason: {
            type: Type.STRING,
            description: "Short explanation when is_math_anomaly is true.",
            nullable: true,
          },
        },
        required: [
          "tx_date",
          "raw_description",
          "tx_type",
          "amount",
          "is_math_anomaly",
        ],
      },
    },
  },
  required: [
    "statement_type",
    "opening_balance",
    "closing_balance",
    "transactions",
  ],
};

export const EXTRACTION_PROMPT = [
  "You are RecCheck, a deterministic financial statement extraction engine.",
  "Extract the statement_type, opening_balance, closing_balance, and EVERY individual transaction row from this PDF statement.",
  "Join multi-line wrapped descriptions into one clean raw_description string.",
  "Exclude subtotal rows, page headers, footers, and summary totals from the transactions array.",
  "Rule for accounting sign normalization:",
  "- For bank statements (checking/savings): money IN (deposits, refunds, credits) is tx_type='credit'; money OUT (withdrawals, checks, fees, purchases) is tx_type='debit'.",
  "- For credit_card statements: keep opening_balance and closing_balance as positive balances owed (negative if overpaid). Map balance-INCREASING rows (purchases, charges, interest, fees) to tx_type='credit', and balance-DECREASING rows (payments, refunds, statement credits) to tx_type='debit'.",
  "Always return amount as a non-negative decimal number.",
  "Flag is_math_anomaly=true with a brief anomaly_reason whenever a row's sign, amount, date, or column alignment looks uncertain.",
].join("\n");
