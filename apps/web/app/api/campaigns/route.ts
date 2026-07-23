import { listCampaigns } from "@/lib/data";
import { jsonWithBigInt } from "@/lib/http";

export async function GET() {
  const campaigns = await listCampaigns();
  return jsonWithBigInt({
    data: campaigns.map((campaign) => ({
      id: campaign.id,
      code: campaign.code,
      slug: campaign.slug,
      title: campaign.title,
      summary: campaign.summary,
      category: campaign.category,
      state: campaign.state,
      safeLocation: campaign.safeLocation,
      status: campaign.status,
      fundingMode: campaign.fundingMode,
      targetMinor: campaign.targetMinor,
      amountCommittedMinor: campaign.amountCommittedMinor,
      amountSettledMinor: campaign.amountSettledMinor,
      minimumContributionMinor: campaign.minimumContributionMinor,
      investorCount: campaign.investorCount,
      fundingClosesAt: campaign.fundingClosesAt,
      expectedHarvestAt: campaign.expectedHarvestAt,
      demonstration: campaign.demonstration,
    })),
    page: { size: campaigns.length, hasMore: false },
  });
}
