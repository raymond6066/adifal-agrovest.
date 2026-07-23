import { randomUUID } from "node:crypto";
import { getSession } from "@/lib/auth";
import { getPortalSnapshot } from "@/lib/data";
import { generateContributionPdf } from "@agrovest/documents";
import { hasPermission } from "@agrovest/permissions";

interface RouteProperties {
  params: Promise<{ contributionId: string }>;
}

export async function GET(request: Request, { params }: RouteProperties) {
  const session = await getSession();
  if (!session) return new Response("Authentication required.", { status: 401 });
  const snapshot = getPortalSnapshot();
  const { contributionId } = await params;
  const contribution = snapshot.contributions.find((item) => item.id === contributionId);
  if (!contribution) return new Response("Document subject not found.", { status: 404 });
  const ownsContribution = session.investorId && contribution.investorId === session.investorId;
  if (!ownsContribution && !hasPermission(session.role, "contribution:read-all")) {
    return new Response("Access denied.", { status: 403 });
  }
  const campaign = snapshot.campaigns.find((item) => item.id === contribution.campaignId);
  const user = snapshot.users.find((item) => item.investorId === contribution.investorId);
  if (!campaign || !user) return new Response("Document data incomplete.", { status: 409 });
  const reference = contribution.documentReferences[0] ?? `RCT-${randomUUID().slice(0, 8)}`;
  const verificationCode = contribution.documentReferences[1] ?? reference;
  const document = await generateContributionPdf({
    type: "RECEIPT",
    reference,
    verificationCode,
    verificationUrl: `${new URL(request.url).origin}/verify?type=DOCUMENT&reference=${encodeURIComponent(verificationCode)}`,
    issuedAt: contribution.settledAt,
    investorName: user.fullName,
    investorReference: contribution.investorId.slice(0, 13),
    campaignTitle: campaign.title,
    campaignCode: campaign.code,
    contributionReference: contribution.reference,
    amountMinor: contribution.amountMinor,
    returnPolicyLabel: campaign.returnPolicy.replaceAll("_", " "),
    demonstration: true,
  });
  return new Response(Uint8Array.from(document.bytes).buffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${reference}.pdf"`,
      "X-Document-SHA256": document.contentHash,
      "Cache-Control": "private, no-store",
    },
  });
}
