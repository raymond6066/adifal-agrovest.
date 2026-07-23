import { WorkflowActionForm } from "@/components/workflow-action-form";
import { requireSession } from "@/lib/auth";
import { getPortalSnapshot } from "@/lib/data";
import { Alert, DataTable, StatusBadge } from "@agrovest/ui";

export const metadata = { title: "Account and security" };

export default async function AccountPage() {
  const session = await requireSession();
  const snapshot = getPortalSnapshot();
  const user = snapshot.users.find((candidate) => candidate.id === session.id);
  const events = snapshot.auditEvents
    .filter((event) => event.actorId === session.id)
    .slice(-10)
    .reverse();
  return (
    <>
      <div className="portal-heading">
        <div>
          <p className="eyebrow">Account and security</p>
          <h1>{session.name}</h1>
          <p>
            {session.email} · {session.role.replaceAll("_", " ")}
          </p>
        </div>
        <StatusBadge status={user?.mfaEnabled ? "MFA_ENABLED" : "MFA_NOT_ENABLED"} />
      </div>
      {!user?.mfaEnabled ? (
        <Alert title="Enable multi-factor authentication" tone="warning">
          Privileged actions and payout-account changes require stronger verification.
        </Alert>
      ) : (
        <Alert title="Multi-factor authentication is enabled" tone="success">
          Keep backup codes offline and revoke any session you do not recognise.
        </Alert>
      )}
      <section className="portal-section portal-grid portal-grid--three">
        {!user?.mfaEnabled ? (
          <WorkflowActionForm
            title="Enable authenticator MFA"
            description="Local mode records an MFA method and creates one-time backup codes."
            command="enable-mfa"
            submitLabel="Enable MFA"
            fields={[]}
          />
        ) : null}
        <WorkflowActionForm
          title="Revoke other sessions"
          description="Immediately invalidates other active account sessions in the persistent session store."
          command="revoke-sessions"
          submitLabel="Revoke other sessions"
          fields={[]}
        />
        <WorkflowActionForm
          title="Notification preferences"
          description="Security, legal and payout messages remain mandatory."
          command="notification-preferences"
          submitLabel="Save preferences"
          fields={[
            {
              name: "preferredChannel",
              label: "Preferred channel",
              type: "select",
              defaultValue: "EMAIL",
              options: [
                { value: "EMAIL", label: "Email" },
                { value: "SMS", label: "SMS" },
                { value: "IN_APP", label: "In-app" },
              ],
            },
          ]}
        />
      </section>
      <section className="portal-section">
        <div className="portal-section__heading">
          <h2>Recent security and account activity</h2>
        </div>
        <DataTable
          caption="Recent account audit events"
          columns={[
            { key: "time", label: "Time" },
            { key: "action", label: "Action" },
            { key: "request", label: "Request ID" },
            { key: "outcome", label: "Outcome" },
          ]}
          rows={events.map((event) => ({
            id: event.id,
            time: event.createdAt.toLocaleString("en-NG", { timeZone: "Africa/Lagos" }),
            action: event.action.replaceAll("_", " "),
            request: event.requestId,
            outcome: <StatusBadge status={event.outcome} />,
          }))}
        />
      </section>
    </>
  );
}
