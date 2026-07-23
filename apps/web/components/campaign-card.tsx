import Link from "next/link";
import { formatMoney } from "@agrovest/finance";
import type { Campaign } from "@agrovest/domain";
import { ProgressBar, StatusBadge } from "@agrovest/ui";

export function CampaignCard({ campaign }: { campaign: Campaign }) {
  const percentage =
    campaign.targetMinor === 0n
      ? 0
      : Number((campaign.amountSettledMinor * 10_000n) / campaign.targetMinor) / 100;
  const daysRemaining = Math.max(
    0,
    Math.ceil((campaign.fundingClosesAt.getTime() - Date.now()) / 86_400_000),
  );
  return (
    <article className="card campaign-card">
      <div className="campaign-card__visual">
        <StatusBadge status={campaign.status} />
        <strong>{campaign.category}</strong>
      </div>
      <div className="campaign-card__body">
        <div className="campaign-card__meta">
          <span>{campaign.safeLocation}</span>
          <span>Risk: {campaign.riskLevel.toLowerCase()}</span>
        </div>
        <h3>{campaign.title}</h3>
        <p style={{ color: "var(--slate-700)", fontSize: ".84rem" }}>{campaign.summary}</p>
        <ProgressBar value={percentage} label={`${campaign.title} verified funding`} />
        <div className="campaign-card__funding">
          <div>
            <strong>{formatMoney(campaign.amountSettledMinor)}</strong>
            <span>verified of {formatMoney(campaign.targetMinor)}</span>
          </div>
          <div style={{ textAlign: "right" }}>
            <strong>{percentage.toFixed(1)}%</strong>
            <span>{daysRemaining} days remaining</span>
          </div>
        </div>
        <div className="campaign-card__footer">
          <span style={{ fontSize: ".74rem", color: "var(--slate-500)" }}>
            From {formatMoney(campaign.minimumContributionMinor)}
          </span>
          <Link href={`/campaigns/${campaign.slug}`}>Review campaign →</Link>
        </div>
      </div>
    </article>
  );
}
