import { WorkflowActionForm } from "@/components/workflow-action-form";
import { requireSession } from "@/lib/auth";
import { getPortalSnapshot } from "@/lib/data";
import { formatMoney, sumMoney } from "@agrovest/finance";
import { DataTable, Stat, StatusBadge } from "@agrovest/ui";

export const metadata = { title: "Operations" };

export default async function OperationsPortalPage() {
  await requireSession(["OPERATIONS_OFFICER", "OPERATIONS_MANAGER", "ADMIN", "SUPER_ADMIN"]);
  const snapshot = getPortalSnapshot();
  const active = snapshot.campaigns.filter((campaign) =>
    ["MOBILISING", "PRODUCTION_ACTIVE", "HARVESTING", "STORAGE", "SELLING", "DELAYED"].includes(
      campaign.status,
    ),
  );
  const publishable = snapshot.progressUpdates.find(
    (update) => update.status === "SUPERVISOR_VERIFIED",
  );
  const productionCampaign =
    snapshot.campaigns.find((campaign) => campaign.status === "PRODUCTION_ACTIVE") ??
    snapshot.campaigns.find((campaign) => campaign.status === "DELAYED");
  return (
    <>
      <div className="portal-heading">
        <div>
          <p className="eyebrow">Farm portfolio control</p>
          <h1>Operations</h1>
          <p>Campaign, farm, evidence, incident, harvest and sales readiness in one queue.</p>
        </div>
      </div>
      <div className="kpi-grid">
        <Stat label="Active cycles" value={active.length} detail="Includes delayed operations" />
        <Stat
          label="Open incidents"
          value={snapshot.incidents.filter((item) => item.status !== "RESOLVED").length}
          detail="Evidence retained"
        />
        <Stat
          label="Verified updates"
          value={snapshot.progressUpdates.filter((item) => item.status === "PUBLISHED").length}
          detail="Investor-visible"
        />
        <Stat
          label="Budget represented"
          value={formatMoney(
            sumMoney(
              active.flatMap((campaign) => campaign.budgetLines.map((line) => line.amountMinor)),
            ),
          )}
          detail="Approved lines"
        />
      </div>

      <section className="portal-section">
        <DataTable
          caption="Campaign operations register"
          columns={[
            { key: "code", label: "Campaign" },
            { key: "farm", label: "Farm" },
            { key: "model", label: "Production scope" },
            { key: "harvest", label: "Expected harvest" },
            { key: "status", label: "Status" },
          ]}
          rows={snapshot.campaigns.map((campaign) => ({
            id: campaign.id,
            code: `${campaign.code} · ${campaign.title}`,
            farm: campaign.farmName,
            model: campaign.hectares ? `${campaign.hectares} hectares` : campaign.capacityLabel,
            harvest: campaign.expectedHarvestAt.toLocaleDateString("en-NG"),
            status: <StatusBadge status={campaign.status} />,
          }))}
        />
      </section>

      <section className="portal-section portal-grid portal-grid--three">
        {publishable ? (
          <WorkflowActionForm
            title="Publish verified update"
            description={`${publishable.title} has supervisor verification and is ready for investor publication.`}
            command="publish-progress-update"
            hidden={{ progressUpdateId: publishable.id }}
            submitLabel="Publish update"
            fields={[]}
          />
        ) : (
          <div className="card portal-card">
            <h3>Investor update queue</h3>
            <p style={{ color: "var(--slate-500)", fontSize: ".78rem" }}>
              No supervisor-verified draft is waiting for publication.
            </p>
          </div>
        )}
        {productionCampaign ? (
          <WorkflowActionForm
            title="Record harvest"
            description="Creates an immutable harvest batch and advances an eligible production cycle."
            command="record-harvest"
            hidden={{ campaignId: productionCampaign.id }}
            submitLabel="Record harvest"
            fields={[
              {
                name: "product",
                label: "Product",
                required: true,
                defaultValue: productionCampaign.category,
              },
              { name: "quantity", label: "Net quantity", required: true },
              { name: "unit", label: "Unit", required: true, defaultValue: "tonnes" },
              { name: "grade", label: "Grade", required: true },
              { name: "warehouse", label: "Receiving warehouse", required: true },
            ]}
          />
        ) : null}
        <WorkflowActionForm
          title="Request campaign sale reconciliation"
          description="Finance records a buyer payment only after dispatch, invoice and evidence checks."
          command="reconcile-sale"
          hidden={{
            campaignId:
              snapshot.campaigns.find((campaign) => campaign.status === "HARVESTING")?.id ??
              productionCampaign?.id ??
              "",
          }}
          submitLabel="Record reconciled sale"
          fields={[
            {
              name: "buyer",
              label: "Buyer",
              required: true,
              defaultValue: "Fictional Demonstration Buyer Ltd",
            },
            { name: "quantity", label: "Quantity", required: true },
            { name: "unit", label: "Unit", required: true, defaultValue: "tonnes" },
            { name: "revenue", label: "Revenue (NGN)", required: true, type: "number" },
          ]}
        />
      </section>
    </>
  );
}
