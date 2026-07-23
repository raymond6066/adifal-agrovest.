import { WorkflowActionForm } from "@/components/workflow-action-form";
import { requireSession } from "@/lib/auth";
import { getPortalSnapshot } from "@/lib/data";
import { assertBalancedJournal, formatMoney, sumMoney } from "@agrovest/finance";
import { Alert, DataTable, Stat, StatusBadge } from "@agrovest/ui";

export const metadata = { title: "Finance and reconciliation" };

export default async function FinancePortalPage() {
  const session = await requireSession([
    "FINANCE_OFFICER",
    "FINANCE_MANAGER",
    "PAYOUT_APPROVER",
    "ADMIN",
    "SUPER_ADMIN",
  ]);
  const snapshot = getPortalSnapshot();
  const balanced = snapshot.journals.every((entry) => {
    try {
      assertBalancedJournal(entry);
      return true;
    } catch {
      return false;
    }
  });
  const reconciledCampaign =
    snapshot.campaigns.find((campaign) => campaign.status === "RECONCILING") ??
    snapshot.campaigns.find((campaign) => campaign.status === "COMPLETED");
  const distribution = snapshot.distributions.find((item) => item.status !== "PAID");
  const allowedCostDefault = reconciledCampaign
    ? sumMoney(reconciledCampaign.budgetLines.map((line) => line.spentMinor || line.amountMinor))
    : 0n;
  return (
    <>
      <div className="portal-heading">
        <div>
          <p className="eyebrow">Finance and reconciliation</p>
          <h1>Campaign subledger</h1>
          <p>
            Immutable journals, sales reconciliation, return calculation and maker-checker payout.
          </p>
        </div>
        <StatusBadge status={balanced ? "LEDGER_BALANCED" : "LEDGER_EXCEPTION"} />
      </div>
      <div className="kpi-grid">
        <Stat
          label="Journal entries"
          value={snapshot.journals.length}
          detail="Every entry has at least two lines"
        />
        <Stat
          label="Trust cash events"
          value={formatMoney(
            sumMoney(
              snapshot.contributions
                .filter((item) => item.status === "SETTLED")
                .map((item) => item.amountMinor),
            ),
          )}
          detail="Demonstration contribution records"
        />
        <Stat
          label="Reconciled sales"
          value={formatMoney(
            sumMoney(
              snapshot.sales.filter((item) => item.reconciled).map((item) => item.revenueMinor),
            ),
          )}
          detail={`${snapshot.sales.length} sales`}
        />
        <Stat
          label="Pending distributions"
          value={snapshot.distributions.filter((item) => item.status !== "PAID").length}
          detail="Approval workflow"
        />
      </div>

      <section className="portal-section">
        <Alert
          title={balanced ? "All in-memory journals balance" : "Ledger exception detected"}
          tone={balanced ? "success" : "danger"}
        >
          Debits and credits are validated before posting. Corrections use reversal journals rather
          than destructive edits.
        </Alert>
      </section>

      <section className="portal-section">
        <DataTable
          caption="Double-entry journals"
          columns={[
            { key: "reference", label: "Reference" },
            { key: "source", label: "Source event" },
            { key: "debits", label: "Debits", align: "right" },
            { key: "credits", label: "Credits", align: "right" },
            { key: "effective", label: "Effective date" },
          ]}
          rows={snapshot.journals.map((entry) => ({
            id: entry.reference,
            reference: entry.reference,
            source: entry.sourceEvent,
            debits: formatMoney(sumMoney(entry.lines.map((line) => line.debitMinor))),
            credits: formatMoney(sumMoney(entry.lines.map((line) => line.creditMinor))),
            effective: entry.effectiveAt.toLocaleString("en-NG", { timeZone: "Africa/Lagos" }),
          }))}
        />
      </section>

      <section className="portal-section portal-grid">
        {reconciledCampaign && !distribution ? (
          <WorkflowActionForm
            title="Prepare return calculation"
            description="Reconciled revenue minus approved allowable costs determines realised net result."
            command="calculate-returns"
            hidden={{ campaignId: reconciledCampaign.id }}
            submitLabel="Calculate and prepare"
            fields={[
              {
                name: "allowableCosts",
                label: "Allowable costs (NGN)",
                type: "number",
                required: true,
                defaultValue: (Number(allowedCostDefault) / 100).toFixed(2),
              },
              {
                name: "principalRecovery",
                label: "Principal recovery pool (NGN, optional)",
                type: "number",
                placeholder: "Leave blank for full eligible principal",
              },
            ]}
          />
        ) : null}
        {distribution ? (
          <div className="card portal-card">
            <h3>{distribution.reference}</h3>
            <p>
              <StatusBadge status={distribution.status} />
            </p>
            <p style={{ fontSize: ".8rem", color: "var(--slate-500)" }}>
              Investor profit pool: {formatMoney(distribution.calculation.investorProfitPoolMinor)}
              <br />
              Principal pool: {formatMoney(distribution.calculation.principalRecoveryPoolMinor)}
              <br />
              Investors: {distribution.calculation.lines.length}
            </p>
            {distribution.status !== "AUTHORISED" ? (
              <WorkflowActionForm
                title="Next maker-checker decision"
                description="The required role depends on the current stage; the preparer cannot approve."
                command="approve-distribution"
                hidden={{ distributionId: distribution.id }}
                submitLabel="Approve current stage"
                fields={[]}
              />
            ) : (
              <WorkflowActionForm
                title="Execute authorised payout"
                description="Records settlement and posts balanced payout journals."
                command="execute-payout"
                hidden={{ distributionId: distribution.id }}
                submitLabel="Execute mock payout"
                fields={[]}
              />
            )}
          </div>
        ) : null}
        <div className="card portal-card">
          <h3>Role controls</h3>
          <ul className="workflow-list">
            <li>
              <div>
                <strong>Current role</strong>
                <span>{session.role.replaceAll("_", " ")}</span>
              </div>
            </li>
            <li>
              <div>
                <strong>Prepare</strong>
                <span>Finance officer or manager</span>
              </div>
            </li>
            <li>
              <div>
                <strong>Review</strong>
                <span>Finance manager, then compliance manager</span>
              </div>
            </li>
            <li>
              <div>
                <strong>Authorise</strong>
                <span>Independent payout approver</span>
              </div>
            </li>
          </ul>
        </div>
      </section>
    </>
  );
}
