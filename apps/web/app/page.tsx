import Link from "next/link";
import { CampaignCard } from "@/components/campaign-card";
import { listCampaigns } from "@/lib/data";
import { formatMoney, sumMoney } from "@agrovest/finance";
import { Stat } from "@agrovest/ui";

export default async function HomePage() {
  const campaigns = await listCampaigns();
  const openCampaigns = campaigns.filter((campaign) => campaign.status === "OPEN");
  const activeCampaigns = campaigns.filter((campaign) =>
    [
      "FUNDED",
      "MOBILISING",
      "PRODUCTION_ACTIVE",
      "HARVESTING",
      "STORAGE",
      "SELLING",
      "DELAYED",
    ].includes(campaign.status),
  );
  const hectaresHundredths = campaigns.reduce(
    (total, campaign) => total + Math.round(Number(campaign.hectares ?? "0") * 100),
    0,
  );
  const settled = sumMoney(campaigns.map((campaign) => campaign.amountSettledMinor));
  return (
    <>
      <section className="hero">
        <div className="container hero__inner">
          <div>
            <p className="eyebrow">Evidence-led agricultural crowdfunding</p>
            <h1>Many contributors. Real farm plans. One accountable record.</h1>
            <p className="hero__lead">
              Fund verified agricultural campaigns fractionally, follow approved field evidence, and
              see how every contribution, cost, sale and payout reconciles.
            </p>
            <div className="hero__actions">
              <Link href="/campaigns" className="button button--primary">
                Explore campaigns
              </Link>
              <Link href="/how-it-works" className="button button--secondary">
                Understand the model
              </Link>
            </div>
          </div>
          <aside className="hero__panel" aria-label="Demonstration portfolio summary">
            <p className="eyebrow">Demonstration portfolio</p>
            <h2>Funding and farm activity, clearly separated</h2>
            <div className="hero__panel-grid">
              <div className="hero__metric">
                <strong>{formatMoney(settled)}</strong>
                <span>verified contributions in fictional data</span>
              </div>
              <div className="hero__metric">
                <strong>{hectaresHundredths / 100}</strong>
                <span>demonstration hectares represented</span>
              </div>
              <div className="hero__metric">
                <strong>{openCampaigns.length}</strong>
                <span>campaigns currently accepting mock contributions</span>
              </div>
              <div className="hero__metric">
                <strong>{activeCampaigns.length}</strong>
                <span>campaigns in farm operations</span>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-heading">
            <p className="eyebrow">Open opportunities</p>
            <h2>Crowdfund a farm in practical fractions</h2>
            <p>
              The one-hectare reference cost is a campaign budget, not an investor minimum. Multiple
              people can jointly fund it from the configured contribution floor.
            </p>
          </div>
          <div className="card-grid">
            {openCampaigns.slice(0, 3).map((campaign) => (
              <CampaignCard key={campaign.id} campaign={campaign} />
            ))}
          </div>
          <div className="form-actions" style={{ marginTop: "2rem" }}>
            <Link href="/campaigns" className="button button--secondary">
              View every campaign
            </Link>
          </div>
        </div>
      </section>

      <section className="section section--warm">
        <div className="container">
          <div className="section-heading">
            <p className="eyebrow">How participation works</p>
            <h2>From contribution to reconciled outcome</h2>
          </div>
          <div className="steps">
            <article className="step">
              <h3>Review and qualify</h3>
              <p>Complete identity checks, investor education and campaign risk acknowledgement.</p>
            </article>
            <article className="step">
              <h3>Contribute fractionally</h3>
              <p>
                Choose units or a custom amount within the minimum, available balance and your
                limit.
              </p>
            </article>
            <article className="step">
              <h3>Follow verified evidence</h3>
              <p>
                Receive only supervisor-verified and approved investor updates from farm operations.
              </p>
            </article>
            <article className="step">
              <h3>See the reconciliation</h3>
              <p>
                Revenue, allowable costs, principal and any realised profit are transparently
                allocated.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="section section--navy">
        <div className="container">
          <div className="section-heading">
            <p className="eyebrow">Transparent by design</p>
            <h2>The contribution amount is not the return.</h2>
            <p>
              Under the default profit-share policy, positive realised net profit is calculated only
              after approved revenue and allowable costs are reconciled. Investors share 30% of that
              positive profit pool in proportion to eligible contributions. Losses are never shown
              as profit.
            </p>
          </div>
          <Link href="/risk-education" className="button button--secondary">
            Read the investor education guide
          </Link>
        </div>
      </section>

      <section className="impact-band" aria-label="Demonstration transparency metrics">
        <Stat label="Campaigns represented" value={campaigns.length} detail="Fictional seed data" />
        <Stat label="Open campaigns" value={openCampaigns.length} detail="Mock payment only" />
        <Stat
          label="Active farm cycles"
          value={activeCampaigns.length}
          detail="Includes delayed cycle"
        />
        <Stat
          label="Completed outcomes"
          value={campaigns.filter((campaign) => campaign.status === "COMPLETED").length}
          detail="Reconciled demonstration"
        />
      </section>
    </>
  );
}
