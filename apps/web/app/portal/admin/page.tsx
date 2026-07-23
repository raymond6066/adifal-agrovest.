import { WorkflowActionForm } from "@/components/workflow-action-form";
import { requireSession } from "@/lib/auth";
import { getPortalSnapshot } from "@/lib/data";
import { formatMoney, sumMoney } from "@agrovest/finance";
import { DataTable, Stat, StatusBadge } from "@agrovest/ui";

export const metadata = { title: "Administration" };

export default async function AdminPortalPage() {
  await requireSession(["CONTENT_MANAGER", "ADMIN", "SUPER_ADMIN"]);
  const snapshot = getPortalSnapshot();
  const draftCampaign = snapshot.campaigns.find((campaign) =>
    [
      "DRAFT",
      "FEASIBILITY_REVIEW",
      "BUDGET_REVIEW",
      "RISK_REVIEW",
      "COMPLIANCE_REVIEW",
      "AWAITING_APPROVAL",
      "APPROVED",
    ].includes(campaign.status),
  );
  return (
    <>
      <div className="portal-heading">
        <div>
          <p className="eyebrow">Administration</p>
          <h1>People, campaigns, farms and controls</h1>
          <p>Privileged changes are reasoned, approval-controlled and immediately auditable.</p>
        </div>
      </div>
      <div className="kpi-grid">
        <Stat
          label="Users"
          value={snapshot.users.length}
          detail={`${snapshot.users.filter((item) => item.accountStatus === "ACTIVE").length} active`}
        />
        <Stat
          label="Campaigns"
          value={snapshot.campaigns.length}
          detail={`${snapshot.campaigns.filter((item) => item.status === "OPEN").length} open`}
        />
        <Stat
          label="Funding target"
          value={formatMoney(sumMoney(snapshot.campaigns.map((item) => item.targetMinor)))}
          detail="Demonstration portfolio"
        />
        <Stat label="Audit events" value={snapshot.auditEvents.length} detail="Hash chained" />
      </div>
      <section className="portal-section">
        <div className="portal-section__heading">
          <h2>User register</h2>
        </div>
        <DataTable
          caption="Platform users"
          columns={[
            { key: "name", label: "User" },
            { key: "role", label: "Role" },
            { key: "kyc", label: "KYC" },
            { key: "mfa", label: "MFA" },
            { key: "status", label: "Status" },
          ]}
          rows={snapshot.users.map((user) => ({
            id: user.id,
            name: `${user.fullName} · ${user.email}`,
            role: user.role.replaceAll("_", " "),
            kyc: <StatusBadge status={user.kycStatus} />,
            mfa: user.mfaEnabled ? "Enabled" : "Not enabled",
            status: <StatusBadge status={user.accountStatus} />,
          }))}
        />
      </section>
      <section className="portal-section portal-grid">
        <WorkflowActionForm
          title="Create campaign draft"
          description="Creates a governed all-or-nothing crowdfunding campaign. The NGN 1,000,000 value is a reference hectare cost, not an investor minimum."
          command="create-campaign"
          submitLabel="Create draft"
          fields={[
            { name: "title", label: "Campaign title", required: true },
            {
              name: "code",
              label: "Campaign code",
              required: true,
              defaultValue: "AGV-MAIZE-2027-006",
            },
            {
              name: "slug",
              label: "Public slug",
              required: true,
              defaultValue: "kaduna-maize-2027-006",
            },
            { name: "category", label: "Commodity", required: true, defaultValue: "Maize" },
            { name: "state", label: "State", required: true, defaultValue: "Kaduna" },
            {
              name: "farmName",
              label: "Farm",
              required: true,
              defaultValue: "Fictional Kaduna Farm",
            },
            { name: "managerName", label: "Manager", required: true, defaultValue: "Amina Bello" },
            {
              name: "hectares",
              label: "Hectares",
              required: true,
              type: "number",
              defaultValue: "1",
            },
            {
              name: "target",
              label: "Funding target (NGN)",
              required: true,
              type: "number",
              defaultValue: "1000000",
            },
            {
              name: "minimumContribution",
              label: "Minimum contribution (NGN)",
              required: true,
              type: "number",
              defaultValue: "5000",
            },
            {
              name: "unitSize",
              label: "Unit size (NGN)",
              required: true,
              type: "number",
              defaultValue: "10000",
            },
            {
              name: "fundingOpensAt",
              label: "Funding opens (ISO)",
              required: true,
              defaultValue: "2027-01-05T08:00:00.000Z",
            },
            {
              name: "fundingClosesAt",
              label: "Funding closes (ISO)",
              required: true,
              defaultValue: "2027-02-05T16:00:00.000Z",
            },
            {
              name: "productionStartsAt",
              label: "Production starts (ISO)",
              required: true,
              defaultValue: "2027-02-15T08:00:00.000Z",
            },
            {
              name: "expectedHarvestAt",
              label: "Expected harvest (ISO)",
              required: true,
              defaultValue: "2027-06-30T08:00:00.000Z",
            },
          ]}
        />
        <div className="card portal-card">
          <h3>Platform operating mode</h3>
          <p>
            <StatusBadge status="DEMO" />
          </p>
          <p style={{ color: "var(--slate-500)", fontSize: ".78rem" }}>
            Mock payments, fictional data, no live public-money acceptance. A compliance-controlled
            change with evidence and named approvers is required for any other mode.
          </p>
        </div>
        <WorkflowActionForm
          title="Create tracked support announcement"
          description="Publishes an in-app demonstration announcement through the notification outbox."
          command="create-announcement"
          submitLabel="Publish announcement"
          fields={[
            { name: "title", label: "Title", required: true },
            { name: "body", label: "Message", type: "textarea", required: true },
            {
              name: "audience",
              label: "Audience",
              type: "select",
              defaultValue: "ALL",
              options: [
                { value: "ALL", label: "All active users" },
                { value: "INVESTORS", label: "Investors" },
                { value: "STAFF", label: "Staff" },
              ],
            },
          ]}
        />
      </section>
      {draftCampaign ? (
        <section className="portal-section">
          <WorkflowActionForm
            title={`Campaign decision: ${draftCampaign.code}`}
            description="A creator cannot approve the same campaign. Each stage keeps record version and comments."
            command="approve-campaign-stage"
            hidden={{ campaignId: draftCampaign.id }}
            submitLabel="Record stage decision"
            fields={[
              {
                name: "stage",
                label: "Approval stage",
                type: "select",
                defaultValue: "OPERATIONS",
                options: [
                  { value: "OPERATIONS", label: "Operations" },
                  { value: "FINANCE", label: "Finance budget" },
                  { value: "RISK", label: "Risk / agronomy" },
                  { value: "COMPLIANCE", label: "Compliance" },
                  { value: "EXECUTIVE", label: "Executive final" },
                ],
              },
              {
                name: "decision",
                label: "Decision",
                type: "select",
                defaultValue: "APPROVED",
                options: [
                  { value: "APPROVED", label: "Approve" },
                  { value: "REJECTED", label: "Reject and return for revision" },
                ],
              },
              { name: "comment", label: "Decision comment", type: "textarea", required: true },
            ]}
          />
        </section>
      ) : null}
    </>
  );
}
