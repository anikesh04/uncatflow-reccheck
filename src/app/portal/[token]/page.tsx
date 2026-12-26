import { ClientPortalView } from "@/components/uncatflow/client-portal-view";
import { PortalExpiredState } from "@/components/uncatflow/portal-expired-state";
import { getMagicLinkPayload } from "@/lib/queries/portal";

export const dynamic = "force-dynamic";

interface ClientPortalPageProps {
  params: Promise<{ token: string }>;
}

export default async function ClientPortalPage({
  params,
}: ClientPortalPageProps) {
  const { token } = await params;
  const lookup = await getMagicLinkPayload(token);

  if (lookup.status === "invalid_or_expired") {
    return <PortalExpiredState />;
  }

  return <ClientPortalView magicToken={token} initialPayload={lookup.payload} />;
}
