import { FieldLogForm } from "@/components/field-log-form";
import { WorkflowActionForm } from "@/components/workflow-action-form";
import { requireSession } from "@/lib/auth";
import { getPortalSnapshot } from "@/lib/data";
import { Alert, DataTable, Stat, StatusBadge } from "@agrovest/ui";

export const metadata = { title: "Field operations" };

export default async function FarmPortalPage() {
  await requireSession(["FARM_MANAGER", "FIELD_OFFICER", "FARM_SUPERVISOR"]);
  const snapshot = getPortalSnapshot();
  const campaign =
    snapshot.campaigns.find((item) => item.status === "PRODUCTION_ACTIVE") ??
    snapshot.campaigns.find((item) => item.status === "DELAYED") ??
    snapshot.campaigns[0];
  if (!campaign) return null;
  const plotId = "33000000-0000-4000-8000-000000000003";
  const logs = snapshot.fieldLogs.filter((item) => item.campaignId === campaign.id);
  const incidents = snapshot.incidents.filter((item) => item.campaignId === campaign.id);
  return (
    <>
      <div className="portal-heading">
        <div>
          <p className="eyebrow">Farm manager PWA</p>
          <h1>{campaign.farmName}</h1>
          <p>{campaign.title} · assigned production cycle</p>
        </div>
        <StatusBadge status={campaign.status} />
      </div>

      <div className="kpi-grid">
        <Stat label="Progress" value="64%" detail="Latest supervisor-verified milestone" />
        <Stat label="Tasks due" value="4" detail="2 require evidence" />
        <Stat
          label="Open incidents"
          value={incidents.filter((item) => item.status !== "RESOLVED").length}
          detail="Critical incidents escalate immediately"
        />
        <Stat
          label="Queued logs"
          value={logs.filter((item) => item.status === "SUBMITTED").length}
          detail="Awaiting supervisor"
        />
      </div>

      {campaign.status === "DELAYED" ? (
        <section className="portal-section">
          <Alert title="Campaign operating under a revised timeline" tone="warning">
            Continue approved mitigation tasks. Original evidence and timestamps must not be edited.
          </Alert>
        </section>
      ) : null}

      <section className="portal-section portal-grid">
        <FieldLogForm campaignId={campaign.id} plotId={plotId} />
        <WorkflowActionForm
          title="Report an incident"
          description="High and critical incidents notify supervisors and operations immediately."
          command="report-incident"
          hidden={{ campaignId: campaign.id }}
          submitLabel="Report incident"
          fields={[
            {
              name: "category",
              label: "Category",
              type: "select",
              defaultValue: "EQUIPMENT_FAILURE",
              options: [
                { value: "DROUGHT", label: "Drought" },
                { value: "FLOODING", label: "Flooding" },
                { value: "PEST", label: "Pest" },
                { value: "DISEASE", label: "Disease" },
                { value: "MORTALITY", label: "Mortality" },
                { value: "EQUIPMENT_FAILURE", label: "Equipment failure" },
                { value: "INPUT_SHORTAGE", label: "Input shortage" },
                { value: "OTHER", label: "Other" },
              ],
            },
            {
              name: "severity",
              label: "Severity",
              type: "select",
              defaultValue: "MEDIUM",
              options: [
                { value: "LOW", label: "Low" },
                { value: "MEDIUM", label: "Medium" },
                { value: "HIGH", label: "High" },
                { value: "CRITICAL", label: "Critical" },
              ],
            },
            { name: "summary", label: "What happened", type: "textarea", required: true },
            { name: "action", label: "Immediate action", type: "textarea", required: true },
          ]}
        />
      </section>

      <section className="portal-section">
        <div className="portal-section__heading">
          <h2>Assigned tasks</h2>
        </div>
        <DataTable
          caption="Assigned farm tasks"
          columns={[
            { key: "task", label: "Task" },
            { key: "due", label: "Due" },
            { key: "inputs", label: "Required inputs" },
            { key: "status", label: "Status" },
          ]}
          rows={[
            {
              id: "1",
              task: "Daily condition and mortality check",
              due: "Today, 16:00",
              inputs: "Field log",
              status: <StatusBadge status="IN_PROGRESS" />,
            },
            {
              id: "2",
              task: "Feed inventory reconciliation",
              due: "Tomorrow",
              inputs: "Stock count",
              status: <StatusBadge status="PLANNED" />,
            },
            {
              id: "3",
              task: "Veterinary milestone evidence",
              due: "26 Jul 2026",
              inputs: "Report and media",
              status: <StatusBadge status="PLANNED" />,
            },
          ]}
        />
      </section>
    </>
  );
}
