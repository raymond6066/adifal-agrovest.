import { WorkflowActionForm } from "@/components/workflow-action-form";
import { requireSession } from "@/lib/auth";
import { getPortalSnapshot } from "@/lib/data";
import { Alert, DataTable, Stat, StatusBadge } from "@agrovest/ui";

export const metadata = { title: "Supervisor review" };

export default async function SupervisorPortalPage() {
  await requireSession(["FARM_SUPERVISOR", "OPERATIONS_MANAGER", "ADMIN", "SUPER_ADMIN"]);
  const snapshot = getPortalSnapshot();
  const pendingLogs = snapshot.fieldLogs.filter((item) => item.status === "SUBMITTED");
  const first = pendingLogs[0];
  return (
    <>
      <div className="portal-heading">
        <div>
          <p className="eyebrow">Evidence control</p>
          <h1>Supervisor review</h1>
          <p>Verify source evidence before any investor-facing update can be published.</p>
        </div>
      </div>
      <div className="kpi-grid">
        <Stat label="Awaiting review" value={pendingLogs.length} detail="Submitted field logs" />
        <Stat
          label="Verified today"
          value={snapshot.fieldLogs.filter((item) => item.status === "VERIFIED").length}
          detail="Immutable decisions"
        />
        <Stat
          label="Open incidents"
          value={snapshot.incidents.filter((item) => item.status !== "RESOLVED").length}
          detail="Across assigned farms"
        />
        <Stat
          label="Draft updates"
          value={snapshot.progressUpdates.filter((item) => item.status !== "PUBLISHED").length}
          detail="Operations publication pending"
        />
      </div>
      <section className="portal-section">
        <DataTable
          caption="Field logs awaiting supervisor review"
          columns={[
            { key: "reference", label: "Reference" },
            { key: "activity", label: "Activity" },
            { key: "condition", label: "Condition" },
            { key: "progress", label: "Progress" },
            { key: "offline", label: "Original time" },
            { key: "status", label: "Status" },
          ]}
          rows={pendingLogs.map((log) => ({
            id: log.id,
            reference: log.reference,
            activity: log.activity,
            condition: log.condition,
            progress: `${log.completionPercent}%`,
            offline: log.offlineCreatedAt.toLocaleString("en-NG", { timeZone: "Africa/Lagos" }),
            status: <StatusBadge status={log.status} />,
          }))}
        />
      </section>
      <section className="portal-section">
        {first ? (
          <WorkflowActionForm
            title={`Verify ${first.reference}`}
            description="Create an investor-update draft linked to the immutable field log."
            command="approve-progress-update"
            hidden={{ fieldLogId: first.id }}
            submitLabel="Verify and create update"
            fields={[
              {
                name: "title",
                label: "Investor update title",
                required: true,
                defaultValue: first.activity,
              },
              {
                name: "narrative",
                label: "Verified narrative",
                type: "textarea",
                required: true,
                defaultValue: first.condition,
              },
            ]}
          />
        ) : (
          <Alert title="Review queue is clear" tone="success">
            New submitted field logs will appear here with their original offline timestamp.
          </Alert>
        )}
      </section>
    </>
  );
}
