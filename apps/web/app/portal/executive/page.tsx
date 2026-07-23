import { requireSession } from "@/lib/auth";
import { getPortalSnapshot } from "@/lib/data";
import { formatMoney, sumMoney } from "@agrovest/finance";
import { DataTable, Stat, StatusBadge } from "@agrovest/ui";

export const metadata = { title: "Executive dashboard" };

export default async function ExecutivePortalPage() {
  await requireSession(["EXECUTIVE_VIEWER", "ADMIN", "SUPER_ADMIN"]);
  const snapshot = getPortalSnapshot();
  const target = sumMoney(snapshot.campaigns.map((campaign) => campaign.targetMinor));
  const settled = sumMoney(snapshot.campaigns.map((campaign) => campaign.amountSettledMinor));
  const byZone = Object.entries(
    snapshot.campaigns.reduce<Record<string, number>>((result, campaign) => {
      result[campaign.geopoliticalZone] = (result[campaign.geopoliticalZone] ?? 0) + 1;
      return result;
    }, {}),
  ).sort((left, right) => right[1] - left[1]);
  const maxZone = Math.max(...byZone.map(([, count]) => count), 1);
  return (
    <>
      <div className="portal-heading">
        <div>
          <p className="eyebrow">Executive read-only view</p>
          <h1>Portfolio performance and exposure</h1>
          <p>Every aggregate below is calculated from the fictional demonstration register.</p>
        </div>
        <a href="/api/reports/executive?format=pdf" className="button button--secondary">
          Export board report
        </a>
      </div>
      <div className="kpi-grid">
        <Stat
          label="Portfolio target"
          value={formatMoney(target)}
          detail="Approved campaign budgets"
        />
        <Stat
          label="Verified funding"
          value={formatMoney(settled)}
          detail={`${target === 0n ? 0 : Number((settled * 10_000n) / target) / 100}% of target`}
        />
        <Stat
          label="Active production"
          value={
            snapshot.campaigns.filter((item) =>
              [
                "MOBILISING",
                "PRODUCTION_ACTIVE",
                "HARVESTING",
                "STORAGE",
                "SELLING",
                "DELAYED",
              ].includes(item.status),
            ).length
          }
          detail="All production models"
        />
        <Stat
          label="Open exceptions"
          value={snapshot.incidents.filter((item) => item.status !== "RESOLVED").length}
          detail="Incident and delay register"
        />
      </div>
      <section className="portal-section portal-grid">
        <div className="card portal-card">
          <h2>Campaigns by geopolitical zone</h2>
          <p className="sr-only">{byZone.map(([zone, count]) => `${zone}: ${count}`).join("; ")}</p>
          <ul className="bar-chart" aria-hidden="true">
            {byZone.map(([zone, count]) => (
              <li key={zone}>
                <span className="bar-chart__label">{zone}</span>
                <span className="bar-chart__track">
                  <span
                    className="bar-chart__fill"
                    style={{ width: `${(count / maxZone) * 100}%` }}
                  />
                </span>
                <strong className="bar-chart__value">{count}</strong>
              </li>
            ))}
          </ul>
        </div>
        <div className="card portal-card">
          <h2>Financial exposure</h2>
          <ul className="workflow-list">
            <li>
              <div>
                <strong>Investor principal represented</strong>
                <span>{formatMoney(settled)}</span>
              </div>
            </li>
            <li>
              <div>
                <strong>Pending payout liability</strong>
                <span>
                  {formatMoney(
                    sumMoney(
                      snapshot.distributions
                        .filter((item) => item.status !== "PAID")
                        .flatMap((item) =>
                          item.calculation.lines.map((line) => line.cashPayoutMinor),
                        ),
                    ),
                  )}
                </span>
              </div>
            </li>
            <li>
              <div>
                <strong>Reconciled sale proceeds</strong>
                <span>
                  {formatMoney(
                    sumMoney(
                      snapshot.sales
                        .filter((item) => item.reconciled)
                        .map((item) => item.revenueMinor),
                    ),
                  )}
                </span>
              </div>
            </li>
            <li>
              <div>
                <strong>Unmatched suspense</strong>
                <span>{formatMoney(0n)}</span>
              </div>
            </li>
          </ul>
        </div>
      </section>
      <section className="portal-section">
        <DataTable
          caption="Campaign executive summary"
          columns={[
            { key: "campaign", label: "Campaign" },
            { key: "state", label: "State" },
            { key: "target", label: "Target", align: "right" },
            { key: "settled", label: "Settled", align: "right" },
            { key: "status", label: "Status" },
          ]}
          rows={snapshot.campaigns.map((campaign) => ({
            id: campaign.id,
            campaign: campaign.title,
            state: campaign.state,
            target: formatMoney(campaign.targetMinor),
            settled: formatMoney(campaign.amountSettledMinor),
            status: <StatusBadge status={campaign.status} />,
          }))}
        />
      </section>
    </>
  );
}
