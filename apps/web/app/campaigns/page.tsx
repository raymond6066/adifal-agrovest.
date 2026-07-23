import { CampaignExplorer } from "@/components/campaign-explorer";
import { listCampaigns } from "@/lib/data";

export const metadata = { title: "Explore farm campaigns" };

export default async function CampaignsPage() {
  const campaigns = await listCampaigns();
  return (
    <>
      <section className="page-hero">
        <div className="container page-hero__inner">
          <p className="eyebrow">Farm campaign catalogue</p>
          <h1>Agricultural campaigns for accountable growth.</h1>
          <p>
            Compare budgets, production schedules, risk categories, funding progress and return
            policies before making a contribution.
          </p>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <CampaignExplorer
            campaigns={campaigns.map((campaign) => ({
              ...campaign,
              targetMinor: campaign.targetMinor.toString(),
              minimumContributionMinor: campaign.minimumContributionMinor.toString(),
              unitSizeMinor: campaign.unitSizeMinor?.toString() ?? null,
              amountCommittedMinor: campaign.amountCommittedMinor.toString(),
              amountSettledMinor: campaign.amountSettledMinor.toString(),
              costPerHectareMinor: campaign.costPerHectareMinor?.toString() ?? null,
              fundingOpensAt: campaign.fundingOpensAt.toISOString(),
              fundingClosesAt: campaign.fundingClosesAt.toISOString(),
              productionStartsAt: campaign.productionStartsAt.toISOString(),
              expectedHarvestAt: campaign.expectedHarvestAt.toISOString(),
            }))}
          />
        </div>
      </section>
    </>
  );
}
