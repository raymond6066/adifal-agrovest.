import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContributionForm } from "@/components/contribution-form";
import { findCampaign } from "@/lib/data";
import { formatMoney } from "@agrovest/finance";
import { Alert, DataTable, ProgressBar, Stat, StatusBadge } from "@agrovest/ui";

interface PageProperties {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProperties): Promise<Metadata> {
  const campaign = await findCampaign((await params).slug);
  return campaign
    ? {
        title: campaign.title,
        description: campaign.summary,
      }
    : { title: "Campaign not found" };
}

export default async function CampaignDetailPage({ params }: PageProperties) {
  const campaign = await findCampaign((await params).slug);
  if (!campaign) notFound();
  const percentage =
    campaign.targetMinor === 0n
      ? 0
      : Number((campaign.amountSettledMinor * 10_000n) / campaign.targetMinor) / 100;
  const remaining = campaign.targetMinor - campaign.amountCommittedMinor;
  const daysRemaining = Math.max(
    0,
    Math.ceil((campaign.fundingClosesAt.getTime() - Date.now()) / 86_400_000),
  );
  const hectaresFunded =
    campaign.costPerHectareMinor && campaign.costPerHectareMinor > 0n
      ? Number((campaign.amountSettledMinor * 100n) / campaign.costPerHectareMinor) / 100
      : null;

  return (
    <>
      <section className="page-hero">
        <div className="container page-hero__inner">
          <div style={{ display: "flex", gap: ".6rem", flexWrap: "wrap", marginBottom: "1rem" }}>
            <StatusBadge status={campaign.status} />
            <StatusBadge status={`${campaign.riskLevel}_RISK`} />
          </div>
          <p className="eyebrow">{campaign.code}</p>
          <h1>{campaign.title}</h1>
          <p>{campaign.summary}</p>
          <p style={{ fontSize: ".84rem" }}>
            {campaign.farmName} · {campaign.safeLocation}
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container campaign-detail">
          <div>
            <Alert title="Demonstration assumptions" tone="warning">
              This fictional campaign uses mock payments. The reference cost, contribution minimum,
              70:30 profit-share policy and other terms are configurable and require approval before
              live use. No return is guaranteed.
            </Alert>

            <div className="metrics-grid" style={{ marginTop: "1.5rem" }}>
              <Stat
                label="Verified funding"
                value={formatMoney(campaign.amountSettledMinor)}
                detail={`${percentage.toFixed(1)}% of target`}
              />
              <Stat
                label="Committed"
                value={formatMoney(campaign.amountCommittedMinor)}
                detail={`${formatMoney(remaining)} available`}
              />
              <Stat
                label="Participation"
                value={`${campaign.investorCount} investors`}
                detail={
                  hectaresFunded === null
                    ? campaign.capacityLabel
                    : `${hectaresFunded} hectares funded`
                }
              />
            </div>

            <section className="campaign-detail__summary" style={{ marginTop: "1.5rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem" }}>
                <div>
                  <p className="eyebrow">Campaign funding</p>
                  <h2 style={{ fontSize: "1.8rem" }}>{formatMoney(campaign.targetMinor)} target</h2>
                </div>
                <div style={{ textAlign: "right" }}>
                  <strong>{daysRemaining} days</strong>
                  <p style={{ color: "var(--slate-500)", fontSize: ".75rem" }}>remaining</p>
                </div>
              </div>
              <ProgressBar value={percentage} label="Verified campaign funding progress" />
              <dl className="metrics-grid" style={{ marginTop: "1.5rem" }}>
                <div>
                  <dt className="stat__label">Funding mode</dt>
                  <dd>{campaign.fundingMode.replaceAll("_", " ")}</dd>
                </div>
                <div>
                  <dt className="stat__label">Minimum</dt>
                  <dd>{formatMoney(campaign.minimumContributionMinor)}</dd>
                </div>
                <div>
                  <dt className="stat__label">Optional unit</dt>
                  <dd>
                    {campaign.unitSizeMinor ? formatMoney(campaign.unitSizeMinor) : "Custom amount"}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="section--compact">
              <div className="section-heading">
                <p className="eyebrow">Use of funds</p>
                <h2>Approved campaign budget</h2>
                <p>The funding target is the sum of approved budget lines.</p>
              </div>
              <DataTable
                caption={`${campaign.title} approved budget`}
                columns={[
                  { key: "category", label: "Category" },
                  { key: "description", label: "Purpose" },
                  { key: "amount", label: "Approved amount", align: "right" },
                ]}
                rows={campaign.budgetLines.map((line) => ({
                  id: line.id,
                  category: line.category.replaceAll("_", " "),
                  description: line.description,
                  amount: formatMoney(line.amountMinor),
                }))}
              />
            </section>

            <section className="section--compact">
              <div className="section-heading">
                <p className="eyebrow">Production control</p>
                <h2>Agronomy and farm accountability</h2>
              </div>
              <div className="card" style={{ padding: "1.5rem" }}>
                <p>{campaign.agronomySummary}</p>
                <dl className="form-grid form-grid--two">
                  <div>
                    <dt className="stat__label">Farm manager</dt>
                    <dd>{campaign.managerName}</dd>
                  </div>
                  <div>
                    <dt className="stat__label">Insurance</dt>
                    <dd>{campaign.insuranceSummary}</dd>
                  </div>
                </dl>
              </div>
            </section>

            <section className="section--compact">
              <div className="section-heading">
                <p className="eyebrow">Schedule</p>
                <h2>Campaign timeline</h2>
              </div>
              <ol className="timeline">
                {campaign.timeline.map((item) => (
                  <li key={`${item.label}-${item.date.toISOString()}`} data-state={item.state}>
                    <strong>{item.label}</strong>
                    <time dateTime={item.date.toISOString()}>
                      {item.date.toLocaleDateString("en-NG", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                        timeZone: "Africa/Lagos",
                      })}
                    </time>
                  </li>
                ))}
              </ol>
            </section>

            <section className="section--compact">
              <div className="section-heading">
                <p className="eyebrow">Return policy</p>
                <h2>Profit is based on realised results</h2>
              </div>
              <div className="card" style={{ padding: "1.5rem" }}>
                <p>
                  Under <strong>{campaign.returnPolicy.replaceAll("_", " ")}</strong>, eligible
                  investors share {campaign.investorProfitShareBps / 100}% of positive realised net
                  profit in proportion to settled, non-refunded contributions. ADIFAL receives{" "}
                  {campaign.adifalProfitShareBps / 100}% of positive realised net profit. Principal
                  recovery follows the signed agreement and actual outcome.
                </p>
                <p style={{ marginBottom: 0 }}>
                  If revenue does not exceed allowable costs, the platform does not fabricate a
                  profit. Loss allocation and any insurance recovery are shown in the final
                  reconciliation.
                </p>
              </div>
            </section>

            <section className="section--compact">
              <div className="section-heading">
                <p className="eyebrow">Key risks</p>
                <h2>What could affect the outcome</h2>
              </div>
              <ul className="prose">
                {campaign.risks.map((risk) => (
                  <li key={risk}>{risk}</li>
                ))}
              </ul>
              <Link href="/risk-disclosure" className="button button--secondary">
                Read the full risk disclosure
              </Link>
            </section>
          </div>

          <aside className="campaign-detail__aside">
            <ContributionForm
              campaignId={campaign.id}
              campaignTitle={campaign.title}
              minimumMinor={campaign.minimumContributionMinor.toString()}
              unitSizeMinor={campaign.unitSizeMinor?.toString() ?? null}
              remainingMinor={remaining.toString()}
              disabled={campaign.status !== "OPEN"}
            />
            <div className="card" style={{ padding: "1.25rem" }}>
              <h2 style={{ fontFamily: "var(--font-sans)", fontSize: "1rem" }}>
                Documents and support
              </h2>
              <p style={{ color: "var(--slate-700)", fontSize: ".82rem" }}>
                Preview the campaign terms and disclosure before consent.
              </p>
              <Link href="/risk-disclosure" style={{ color: "var(--green-700)", fontWeight: 750 }}>
                Risk disclosure
              </Link>
              <br />
              <Link href="/complaints" style={{ color: "var(--green-700)", fontWeight: 750 }}>
                Complaint and contact route
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
