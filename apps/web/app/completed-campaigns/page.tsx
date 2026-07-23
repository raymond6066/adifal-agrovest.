import { CampaignCard } from "@/components/campaign-card";
import { listCampaigns } from "@/lib/data";

export const metadata = { title: "Completed campaigns" };

export default async function CompletedCampaignsPage() {
  const campaigns = (await listCampaigns()).filter((campaign) => campaign.status === "COMPLETED");
  return (
    <>
      <section className="page-hero">
        <div className="container page-hero__inner">
          <p className="eyebrow">Completed outcomes</p>
          <h1>See the full agricultural result.</h1>
          <p>
            Completed records show funding, operations, harvest, revenue, costs, return calculation
            and settlement as separate, reconcilable facts.
          </p>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <div className="card-grid">
            {campaigns.map((campaign) => (
              <CampaignCard key={campaign.id} campaign={campaign} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
