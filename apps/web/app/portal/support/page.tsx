import { WorkflowActionForm } from "@/components/workflow-action-form";
import { requireSession } from "@/lib/auth";
import { getPortalSnapshot } from "@/lib/data";
import { DataTable, Stat, StatusBadge } from "@agrovest/ui";

export const metadata = { title: "Support and complaints" };

export default async function SupportPortalPage() {
  const session = await requireSession();
  const snapshot = getPortalSnapshot();
  const canManage = ["CUSTOMER_SUPPORT", "ADMIN", "SUPER_ADMIN"].includes(session.role);
  const tickets = canManage
    ? snapshot.tickets
    : snapshot.tickets.filter((ticket) => ticket.userId === session.id);
  return (
    <>
      <div className="portal-heading">
        <div>
          <p className="eyebrow">Support, complaints and disputes</p>
          <h1>{canManage ? "Case management queue" : "Your support cases"}</h1>
          <p>Every request receives a reference, priority, status and audit history.</p>
        </div>
      </div>
      <div className="kpi-grid">
        <Stat
          label="Open"
          value={tickets.filter((item) => item.status === "OPEN").length}
          detail="Awaiting assignment"
        />
        <Stat
          label="In progress"
          value={tickets.filter((item) => item.status === "IN_PROGRESS").length}
          detail="Assigned cases"
        />
        <Stat
          label="Resolved"
          value={tickets.filter((item) => item.status === "RESOLVED").length}
          detail="Closed with outcome"
        />
        <Stat
          label="Urgent"
          value={tickets.filter((item) => item.priority === "URGENT").length}
          detail="Immediate escalation"
        />
      </div>
      <section className="portal-section portal-grid">
        <WorkflowActionForm
          title="Create support request"
          description="Finance and compliance categories are automatically restricted to the appropriate team."
          command="support-ticket"
          submitLabel="Create ticket"
          fields={[
            {
              name: "category",
              label: "Category",
              type: "select",
              defaultValue: "GENERAL",
              options: [
                { value: "GENERAL", label: "General support" },
                { value: "PAYMENT_DISPUTE", label: "Payment dispute" },
                { value: "PAYOUT_DISPUTE", label: "Payout dispute" },
                { value: "CAMPAIGN_COMPLAINT", label: "Campaign complaint" },
                { value: "KYC_APPEAL", label: "KYC appeal" },
                { value: "PRODUCT_FULFILMENT", label: "Product fulfilment" },
                { value: "ACCESSIBILITY", label: "Accessibility" },
              ],
            },
            {
              name: "subject",
              label: "Subject and requested outcome",
              type: "textarea",
              required: true,
            },
            {
              name: "priority",
              label: "Priority",
              type: "select",
              defaultValue: "NORMAL",
              options: [
                { value: "LOW", label: "Low" },
                { value: "NORMAL", label: "Normal" },
                { value: "HIGH", label: "High" },
                { value: "URGENT", label: "Urgent" },
              ],
            },
          ]}
        />
        <div className="card portal-card">
          <h2>What to include</h2>
          <ul className="workflow-list">
            <li>
              <div>
                <strong>Reference</strong>
                <span>Campaign, contribution, payment or payout</span>
              </div>
            </li>
            <li>
              <div>
                <strong>Facts</strong>
                <span>What happened and when</span>
              </div>
            </li>
            <li>
              <div>
                <strong>Outcome</strong>
                <span>What resolution you are seeking</span>
              </div>
            </li>
            <li>
              <div>
                <strong>Safe evidence</strong>
                <span>Never send passwords or MFA codes</span>
              </div>
            </li>
          </ul>
        </div>
      </section>
      <section className="portal-section">
        <DataTable
          caption="Support tickets"
          columns={[
            { key: "reference", label: "Reference" },
            { key: "subject", label: "Subject" },
            { key: "category", label: "Category" },
            { key: "priority", label: "Priority" },
            { key: "created", label: "Created" },
            { key: "status", label: "Status" },
          ]}
          rows={tickets.map((ticket) => ({
            id: ticket.id,
            reference: ticket.reference,
            subject: ticket.subject,
            category: ticket.category.replaceAll("_", " "),
            priority: <StatusBadge status={ticket.priority} />,
            created: ticket.createdAt.toLocaleString("en-NG", { timeZone: "Africa/Lagos" }),
            status: <StatusBadge status={ticket.status} />,
          }))}
        />
      </section>
    </>
  );
}
