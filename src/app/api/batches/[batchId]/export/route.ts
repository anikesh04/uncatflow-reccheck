import { NextResponse, type NextRequest } from "next/server";
import {
  buildExportFileName,
  exportFormatSchema,
  generateBatchCsv,
} from "@/lib/export/csv-generator";
import { isSupabaseConfigured } from "@/lib/env";
import {
  getBatchReceiptSignedUrls,
  RECEIPT_EXPORT_TTL_SECONDS,
} from "@/lib/queries/receipt-urls";
import { assertBillingActiveForWrite } from "@/lib/stripe/quota";
import { createClient } from "@/lib/supabase/server";
import { ERR_BILLING_INACTIVE } from "@/types/domain";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ batchId: string }> },
) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "CONFIG_ERROR", message: "Supabase is not configured." },
      { status: 500 },
    );
  }

  const { batchId } = await context.params;
  if (!UUID_REGEX.test(batchId)) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", message: "Invalid batch identifier." },
      { status: 400 },
    );
  }

  const rawFormat = request.nextUrl.searchParams.get("format") ?? "";
  const parsedFormat = exportFormatSchema.safeParse(rawFormat);
  if (!parsedFormat.success) {
    return NextResponse.json(
      {
        error: "VALIDATION_ERROR",
        message: "Format must be one of: qbo_3col, qbo_4col, xero.",
      },
      { status: 400 },
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "UNAUTHORIZED", message: "Authentication required." },
      { status: 401 },
    );
  }

  // Gate 3: Lock CSV export when subscription is past_due or canceled.
  const billingCheck = await assertBillingActiveForWrite(supabase, user.id);
  if (!billingCheck.ok) {
    const status = billingCheck.code === ERR_BILLING_INACTIVE ? 402 : 500;
    return NextResponse.json(
      { error: billingCheck.code, message: billingCheck.message },
      { status },
    );
  }

  const { data: batch, error: batchError } = await supabase
    .from("statement_batches")
    .select("id, title, discrepancy_cents, is_reconciled")
    .eq("id", batchId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (batchError) {
    return NextResponse.json(
      { error: "DB_ERROR", message: batchError.message },
      { status: 500 },
    );
  }
  if (!batch) {
    return NextResponse.json(
      { error: "NOT_FOUND", message: "Statement batch was not found." },
      { status: 404 },
    );
  }

  // Hard RecCheck Math Gate: refuse CSV export unless discrepancy === $0.00.
  if (batch.discrepancy_cents !== 0 || !batch.is_reconciled) {
    return NextResponse.json(
      {
        error: "MATH_GATE_BLOCKED",
        message:
          "Batch must balance to $0.00 discrepancy before exporting a ledger CSV.",
      },
      { status: 409 },
    );
  }

  const { data: transactions, error: txError } = await supabase
    .from("transactions")
    .select("*")
    .eq("batch_id", batch.id)
    .eq("user_id", user.id)
    .order("tx_date", { ascending: true })
    .order("row_index", { ascending: true });

  if (txError) {
    return NextResponse.json(
      { error: "DB_ERROR", message: txError.message },
      { status: 500 },
    );
  }

  const rows = transactions ?? [];
  const receiptUrls = await getBatchReceiptSignedUrls(
    rows,
    RECEIPT_EXPORT_TTL_SECONDS,
    supabase,
  );

  const csvContent = generateBatchCsv(rows, parsedFormat.data, receiptUrls);
  const fileName = buildExportFileName(batch.title, parsedFormat.data);

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
