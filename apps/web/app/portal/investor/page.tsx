import Link from "next/link";
import { KycForm } from "@/components/kyc-form";
import { requireSession } from "@/lib/auth";
import { getPortalSnapshot } from "@/lib/data";
import { formatMoney, sumMoney } from "@agrovest/finance";
import { Alert, DataTable, Stat, StatusBadge } from "@agrovest/ui";

export const metadata = { title: "Investor portfolio" };

export default async function InvestorPortalPage() {
  const session = await requireSession(["INVESTOR", "INVESTOR_ORGANISATION_REPRESENTATIVE"]);
  const snapshot = getPortalSnapshot();
  const user = snapshot.users.find((candidate) => candidate.id === session.id);
  const investorId = session.investorId ?? user?.investorId;
  const contributions = investorId
    ? snapshot.contributions.filter((item) => item.investorId === investorId)
    : [];
  const reservations = investorId
    ? snapshot.reservations.filter(
        (item) => item.investorId === investorId && item.status === "ACTIVE",
      )
    : [];
  const activePrincipal = sumMoney(
    contributions.filter((item) => item.status === "SETTLED").map((item) => item.amountMinor),
  );
  const returnedPrincipal = contributions
    .filter((item) => item.status === "SETTLED")
    .reduce((total, item) => {
      const campaign = snapshot.campaigns.find((candidate) => candidate.id === item.campaignId);
      return total + (campaign?.status === "COMPLETED" ? item.amountMinor : 0n);
    }, 0n);
  const unread = snapshot.notifications.filter(
    (notification) => notification.userId === session.id && !notification.readAt,
  );

  return (
    <>
      <div className="portal-heading">
        <div>
          <p className="eyebrow">Investor portal</p>
          <h1>Good day, {session.name.split(" ")[0]}.</h1>
          <p>Portfolio figures come from settled contributions and immutable ledger events.</p>
        </div>
        <Link href="/campaigns" className="button button--primary">
          Explore campaigns
        </Link>
      </div>

      <div className="kpi-grid">
        <Stat
          label="Total contributed"
          value={formatMoney(activePrincipal)}
          detail={`${contributions.length} records`}
        />
        <Stat
          label="Pending"
          value={formatMoney(sumMoney(reservations.map((item) => item.amountMinor)))}
          detail={`${reservations.length} active reservations`}
        />
        <Stat
          label="Returned principal"
          value={formatMoney(returnedPrincipal)}
          detail="Completed campaign records"
        />
        <Stat label="Unread updates" value={unread.length} detail="Verified notifications" />
      </div>

      {(user?.kycStatus ?? session.kycStatus) !== "VERIFIED" ? (
        <section className="portal-section">
          <Alert title="Identity verification required" tone="warning">
            Complete KYC, investor education and suitability before your first contribution.
          </Alert>
          <div style={{ marginTop: "1rem" }}>
            <KycForm />
          </div>
        </section>
      ) : (
        <section className="portal-section">
          <Alert title="KYC verified" tone="success">
            Identity checks are current. Campaign-specific risk acknowledgement is still required
            for every material disclosure version.
          </Alert>
        </section>
      )}

      <section className="portal-section">
        <div className="portal-section__heading">
          <h2>Contributions</h2>
          <a href="/api/reports/portfolio?format=pdf" className="button button--secondary">
            Download statement
          </a>
        </div>
        <DataTable
          caption="Investor contributions"
          columns={[
            { key: "reference", label: "Reference" },
            { key: "campaign", label: "Campaign" },
            { key: "amount", label: "Amount", align: "right" },
            { key: "status", label: "Status" },
            { key: "documents", label: "Documents" },
          ]}
          rows={contributions.map((contribution) => {
            const campaign = snapshot.campaigns.find((item) => item.id === contribution.campaignId);
            return {
              id: contribution.id,
              reference: contribution.reference,
              campaign: campaign?.title ?? contribution.campaignId,
              amount: formatMoney(contribution.amountMinor),
              status: <StatusBadge status={contribution.status} />,
              documents: (
                <Link
                  href={`/api/documents/${contribution.id}`}
                  style={{ color: "var(--green-700)", fontWeight: 750 }}
                >
                  Receipt / certificate
                </Link>
              ),
            };
          })}
        />
      </section>

      <section className="portal-section portal-grid">
        <div className="card portal-card">
          <h2>Upcoming milestones</h2>
          <ul className="workflow-list">
            {snapshot.campaigns
              .filter((campaign) =>
                contributions.some((contribution) => contribution.campaignId === campaign.id),
              )
              .flatMap((campaign) =>
                campaign.timeline
                  .filter((item) => item.state !== "COMPLETE")
                  .slice(0, 2)
                  .map((item) => ({ ...item, campaign: campaign.title })),
              )
              .slice(0, 5)
              .map((item) => (
                <li key={`${item.campaign}-${item.label}`}>
                  <div>
                    <strong>{item.label}</strong>
                    <span>{item.campaign}</span>
                  </div>
                  <time style={{ fontSize: ".72rem" }}>
                    {item.date.toLocaleDateString("en-NG")}
                  </time>
                </li>
              ))}
          </ul>
        </div>
        <div className="card portal-card">
          <h2>Notifications</h2>
          <ul className="workflow-list">
            {snapshot.notifications
              .filter((notification) => notification.userId === session.id)
              .slice(0, 5)
              .map((notification) => (
                <li key={notification.id}>
                  <div>
                    <strong>{notification.title}</strong>
                    <span>{notification.body}</span>
                  </div>
                  <Link
                    href={notification.link}
                    style={{ color: "var(--green-700)", fontSize: ".72rem" }}
                  >
                    Open
                  </Link>
                </li>
              ))}
          </ul>
        </div>
      </section>
    </>
  );
}
