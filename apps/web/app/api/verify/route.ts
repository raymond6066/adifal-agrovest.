import { findCampaign } from "@/lib/data";
import { getDemoWorkflowStore } from "@agrovest/domain";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const type = url.searchParams.get("type");
  const reference = url.searchParams.get("reference")?.trim() ?? "";
  if (!reference || !["CAMPAIGN", "DOCUMENT"].includes(type ?? "")) {
    return Response.json(
      {
        error: {
          code: "INVALID_VERIFICATION_REQUEST",
          message: "Choose a reference type and enter a reference.",
          requestId: crypto.randomUUID(),
        },
      },
      { status: 422 },
    );
  }
  if (type === "CAMPAIGN") {
    const campaign = await findCampaign(reference);
    if (!campaign) {
      return Response.json(
        {
          error: {
            code: "REFERENCE_NOT_FOUND",
            message: "No campaign matches this reference.",
            requestId: crypto.randomUUID(),
          },
        },
        { status: 404 },
      );
    }
    return Response.json({
      data: {
        type: "CAMPAIGN",
        reference: campaign.code,
        title: campaign.title,
        status: campaign.status,
        valid: !["CANCELLED", "ARCHIVED"].includes(campaign.status),
        demonstration: campaign.demonstration,
      },
    });
  }
  const snapshot = getDemoWorkflowStore().snapshot();
  const contribution = snapshot.contributions.find((item) =>
    item.documentReferences.some((documentReference) =>
      documentReference.toLowerCase().includes(reference.toLowerCase()),
    ),
  );
  if (!contribution) {
    return Response.json(
      {
        error: {
          code: "REFERENCE_NOT_FOUND",
          message: "No issued document matches this verification code.",
          requestId: crypto.randomUUID(),
        },
      },
      { status: 404 },
    );
  }
  const matched = contribution.documentReferences.find((item) =>
    item.toLowerCase().includes(reference.toLowerCase()),
  );
  return Response.json({
    data: {
      type: "DOCUMENT",
      reference: matched,
      title: "Issued contribution document",
      status: "VALID",
      valid: true,
      issuedAt: contribution.settledAt.toISOString(),
      demonstration: true,
    },
  });
}
