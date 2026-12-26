import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { getDashboardContext } from "@/lib/queries/dashboard";

interface DashboardPageProps {
  searchParams: Promise<{ client?: string; billing?: string }>;
}

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const params = await searchParams;
  let data;

  try {
    data = await getDashboardContext();
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      redirect("/login?next=/dashboard");
    }
    throw err;
  }

  const selectedClientId = params.client ?? null;
  const billingParam = params.billing ?? null;

  return (
    <DashboardShell
      data={data}
      selectedClientId={selectedClientId}
      billingParam={billingParam}
    />
  );
}
