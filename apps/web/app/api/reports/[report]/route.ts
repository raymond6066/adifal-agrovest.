import { randomUUID } from "node:crypto";
import { getSession } from "@/lib/auth";
import { getPortalSnapshot } from "@/lib/data";
import { formatMoney } from "@agrovest/finance";
import {
  generateCsv,
  generateReportPdf,
  generateXlsx,
  type ReportDefinition,
} from "@agrovest/reports";

interface RouteProperties {
  params: Promise<{ report: string }>;
}

export async function GET(request: Request, { params }: RouteProperties) {
  const session = await getSession();
  if (!session) return new Response("Authentication required.", { status: 401 });
  const reportType = (await params).report;
  const format = new URL(request.url).searchParams.get("format") ?? "csv";
  if (!["csv", "xlsx", "pdf"].includes(format)) {
    return new Response("Unsupported report format.", { status: 422 });
  }
  const snapshot = getPortalSnapshot();
  let definition: ReportDefinition;
  if (reportType === "portfolio") {
    const contributions = snapshot.contributions.filter(
      (item) => item.investorId === session.investorId,
    );
    definition = {
      title: "Investor portfolio statement",
      reference: `RPT-PORTFOLIO-${randomUUID().slice(0, 8).toUpperCase()}`,
      generatedAt: new Date(),
      demonstration: true,
      columns: [
        { key: "reference", label: "Contribution reference" },
        { key: "campaign", label: "Campaign" },
        { key: "amount", label: "Amount" },
        { key: "status", label: "Status" },
        { key: "settled", label: "Settled at" },
      ],
      rows: contributions.map((item) => ({
        reference: item.reference,
        campaign:
          snapshot.campaigns.find((campaign) => campaign.id === item.campaignId)?.title ??
          item.campaignId,
        amount: formatMoney(item.amountMinor),
        status: item.status,
        settled: item.settledAt,
      })),
    };
  } else if (reportType === "audit") {
    if (!["INTERNAL_AUDITOR", "SUPER_ADMIN"].includes(session.role)) {
      return new Response("Access denied.", { status: 403 });
    }
    definition = {
      title: "Governance audit event report",
      reference: `RPT-AUDIT-${randomUUID().slice(0, 8).toUpperCase()}`,
      generatedAt: new Date(),
      demonstration: true,
      columns: [
        { key: "time", label: "Time" },
        { key: "action", label: "Action" },
        { key: "object", label: "Object" },
        { key: "actor", label: "Actor role" },
        { key: "request", label: "Request ID" },
        { key: "hash", label: "Event hash" },
      ],
      rows: snapshot.auditEvents.map((event) => ({
        time: event.createdAt,
        action: event.action,
        object: `${event.objectType}:${event.objectId}`,
        actor: event.actorRole,
        request: event.requestId,
        hash: event.eventHash,
      })),
    };
  } else if (reportType === "executive") {
    if (!["EXECUTIVE_VIEWER", "ADMIN", "SUPER_ADMIN"].includes(session.role)) {
      return new Response("Access denied.", { status: 403 });
    }
    definition = {
      title: "Executive campaign portfolio",
      reference: `RPT-EXEC-${randomUUID().slice(0, 8).toUpperCase()}`,
      generatedAt: new Date(),
      demonstration: true,
      columns: [
        { key: "code", label: "Campaign code" },
        { key: "title", label: "Title" },
        { key: "state", label: "State" },
        { key: "target", label: "Target" },
        { key: "settled", label: "Settled" },
        { key: "status", label: "Status" },
      ],
      rows: snapshot.campaigns.map((campaign) => ({
        code: campaign.code,
        title: campaign.title,
        state: campaign.state,
        target: formatMoney(campaign.targetMinor),
        settled: formatMoney(campaign.amountSettledMinor),
        status: campaign.status,
      })),
    };
  } else {
    return new Response("Report not found.", { status: 404 });
  }

  const bytes =
    format === "csv"
      ? generateCsv(definition)
      : format === "xlsx"
        ? await generateXlsx(definition)
        : await generateReportPdf(definition);
  const contentType =
    format === "csv"
      ? "text/csv; charset=utf-8"
      : format === "xlsx"
        ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        : "application/pdf";
  return new Response(Uint8Array.from(bytes).buffer, {
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${definition.reference}.${format}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
