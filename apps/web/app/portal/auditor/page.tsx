import { requireSession } from "@/lib/auth";
import { getPortalSnapshot } from "@/lib/data";
import { verifyAuditChain } from "@agrovest/domain";
import { assertBalancedJournal, formatMoney, sumMoney } from "@agrovest/finance";
import { Alert, DataTable, Stat, StatusBadge } from "@agrovest/ui";

export const metadata = { title: "Internal audit" };

export default async function AuditorPortalPage() {
  await requireSession(["INTERNAL_AUDITOR", "SUPER_ADMIN"]);
  const snapshot = getPortalSnapshot();
  const chainValid = verifyAuditChain(snapshot.auditEvents);
  const journalsBalanced = snapshot.journals.every((entry) => {
    try {
      assertBalancedJournal(entry);
      return true;
    } catch {
      return false;
    }
  });
  return (
    <>
      <div className="portal-heading">
        <div>
          <p className="eyebrow">Read-only internal audit</p>
          <h1>Trace significant actions without modifying data</h1>
          <p>
            Audit exports are allowed; mutation controls are deliberately absent from this role.
          </p>
        </div>
        <a href="/api/reports/audit?format=csv" className="button button--secondary">
          Export approved audit report
        </a>
      </div>
      <div className="kpi-grid">
        <Stat
          label="Audit events"
          value={snapshot.auditEvents.length}
          detail="Append-only sequence"
        />
        <Stat
          label="Hash chain"
          value={chainValid ? "Valid" : "Exception"}
          detail="Tamper evidence"
        />
        <Stat
          label="Journals"
          value={snapshot.journals.length}
          detail={journalsBalanced ? "All balanced" : "Exception found"}
        />
        <Stat
          label="Approvals"
          value={snapshot.approvals.length}
          detail="Maker-checker decisions"
        />
      </div>
      <section className="portal-section">
        <Alert title="Auditor access is read-only" tone="info">
          This portal can inspect and export approved records. Server permissions deny data
          modification, payment verification, update publication and payout approval.
        </Alert>
      </section>
      <section className="portal-section">
        <DataTable
          caption="Tamper-evident audit events"
          columns={[
            { key: "time", label: "Time" },
            { key: "action", label: "Action" },
            { key: "object", label: "Object" },
            { key: "role", label: "Actor role" },
            { key: "hash", label: "Hash" },
            { key: "outcome", label: "Outcome" },
          ]}
          rows={snapshot.auditEvents.map((event) => ({
            id: event.id,
            time: event.createdAt.toLocaleString("en-NG", { timeZone: "Africa/Lagos" }),
            action: event.action,
            object: `${event.objectType} · ${event.objectId.slice(0, 8)}`,
            role: event.actorRole.replaceAll("_", " "),
            hash: event.eventHash.slice(0, 16),
            outcome: <StatusBadge status={event.outcome} />,
          }))}
        />
      </section>
      <section className="portal-section">
        <DataTable
          caption="Journal control totals"
          columns={[
            { key: "reference", label: "Journal" },
            { key: "source", label: "Source" },
            { key: "debit", label: "Debit", align: "right" },
            { key: "credit", label: "Credit", align: "right" },
          ]}
          rows={snapshot.journals.map((entry) => ({
            id: entry.reference,
            reference: entry.reference,
            source: entry.sourceEvent,
            debit: formatMoney(sumMoney(entry.lines.map((line) => line.debitMinor))),
            credit: formatMoney(sumMoney(entry.lines.map((line) => line.creditMinor))),
          }))}
        />
      </section>
    </>
  );
}
