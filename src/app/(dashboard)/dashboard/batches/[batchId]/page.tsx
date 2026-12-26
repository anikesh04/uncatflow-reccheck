import { notFound, redirect } from "next/navigation";
import { ReconciliationWorkbench } from "@/components/reccheck/reconciliation-workbench";
import { getAppBaseUrl } from "@/lib/env";
import { getBatchReconciliationPayload } from "@/lib/queries/batches";
import { getBatchReceiptSignedUrls } from "@/lib/queries/receipt-urls";

interface BatchWorkbenchPageProps {
  params: Promise<{ batchId: string }>;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function BatchWorkbenchPage({
  params,
}: BatchWorkbenchPageProps) {
  const { batchId } = await params;
  if (!UUID_REGEX.test(batchId)) {
    notFound();
  }

  let payload;
  try {
    payload = await getBatchReconciliationPayload(batchId);
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      redirect(`/login?next=/dashboard/batches/${batchId}`);
    }
    throw err;
  }

  if (!payload) {
    notFound();
  }

  const initialReceiptUrls = await getBatchReceiptSignedUrls(payload.transactions);

  return (
    <ReconciliationWorkbench
      initialBatch={payload.batch}
      client={payload.client}
      initialTransactions={payload.transactions}
      initialReceiptUrls={initialReceiptUrls}
      quota={payload.quota}
      appBaseUrl={getAppBaseUrl()}
    />
  );
}
