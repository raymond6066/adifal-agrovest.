import { WorkflowActionForm } from "@/components/workflow-action-form";
import { requireSession } from "@/lib/auth";
import { getPortalSnapshot } from "@/lib/data";
import { Alert, DataTable, Stat, StatusBadge } from "@agrovest/ui";

export const metadata = { title: "Compliance and KYC" };

export default async function CompliancePortalPage() {
  await requireSession([
    "KYC_OFFICER",
    "COMPLIANCE_OFFICER",
    "COMPLIANCE_MANAGER",
    "ADMIN",
    "SUPER_ADMIN",
  ]);
  const snapshot = getPortalSnapshot();
  const reviewCase = snapshot.kycCases.find((item) =>
    ["SUBMITTED", "UNDER_REVIEW", "NEEDS_INFORMATION"].includes(item.status),
  );
  return (
    <>
      <div className="portal-heading">
        <div>
          <p className="eyebrow">Compliance gate</p>
          <h1>Identity, suitability and operating authority</h1>
          <p>Local development is DEMO mode with no live public-money acceptance.</p>
        </div>
        <StatusBadge status="DEMO" />
      </div>
      <div className="kpi-grid">
        <Stat label="KYC cases" value={snapshot.kycCases.length} detail="All statuses" />
        <Stat
          label="Verified"
          value={snapshot.kycCases.filter((item) => item.status === "VERIFIED").length}
          detail="Current checks"
        />
        <Stat
          label="Needs review"
          value={
            snapshot.kycCases.filter((item) =>
              ["SUBMITTED", "UNDER_REVIEW", "NEEDS_INFORMATION"].includes(item.status),
            ).length
          }
          detail="Manual review queue"
        />
        <Stat label="Overrides" value="0" detail="Every override needs authority and reason" />
      </div>
      <section className="portal-section">
        <Alert title="Production operating gate is closed" tone="warning">
          REGULATED_CROWDFUNDING cannot be activated until regulatory basis, intermediary or
          custodian arrangements, approved legal documents, payment provider, effective dates and
          named authorisers are recorded.
        </Alert>
      </section>
      <section className="portal-section">
        <DataTable
          caption="KYC review queue"
          columns={[
            { key: "reference", label: "Reference" },
            { key: "identity", label: "Masked identity" },
            { key: "pep", label: "PEP declaration" },
            { key: "submitted", label: "Submitted" },
            { key: "status", label: "Status" },
          ]}
          rows={snapshot.kycCases.map((item) => ({
            id: item.id,
            reference: item.reference,
            identity: item.maskedIdentityNumber,
            pep: item.politicallyExposed ? "Declared" : "No",
            submitted: item.submittedAt.toLocaleString("en-NG", { timeZone: "Africa/Lagos" }),
            status: <StatusBadge status={item.status} />,
          }))}
        />
      </section>
      {reviewCase ? (
        <section className="portal-section">
          <WorkflowActionForm
            title={`Review ${reviewCase.reference}`}
            description="Full identity values remain masked here. Decision reason is mandatory and audited."
            command="review-kyc"
            hidden={{ kycCaseId: reviewCase.id }}
            submitLabel="Record KYC decision"
            fields={[
              {
                name: "decision",
                label: "Decision",
                type: "select",
                defaultValue: "VERIFIED",
                options: [
                  { value: "VERIFIED", label: "Verified" },
                  { value: "NEEDS_INFORMATION", label: "Needs information" },
                  { value: "REJECTED", label: "Rejected" },
                ],
              },
              { name: "reason", label: "Decision reason", type: "textarea", required: true },
            ]}
          />
        </section>
      ) : null}
    </>
  );
}
