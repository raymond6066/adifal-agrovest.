import { getConfig } from "@agrovest/config";
import { getDemoWorkflowStore } from "@agrovest/domain";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const configuration = getConfig();
  if (
    configuration.NODE_ENV === "production" &&
    request.headers.get("authorization") !== `Bearer ${configuration.METRICS_TOKEN}`
  ) {
    return new Response("Unauthorized", { status: 401 });
  }
  const snapshot = getDemoWorkflowStore().snapshot();
  const lines = [
    "# HELP agrovest_campaigns_total Campaign records",
    "# TYPE agrovest_campaigns_total gauge",
    `agrovest_campaigns_total ${snapshot.campaigns.length}`,
    "# HELP agrovest_contributions_total Contribution records",
    "# TYPE agrovest_contributions_total gauge",
    `agrovest_contributions_total ${snapshot.contributions.length}`,
    "# HELP agrovest_field_logs_pending Submitted field logs",
    "# TYPE agrovest_field_logs_pending gauge",
    `agrovest_field_logs_pending ${snapshot.fieldLogs.filter((item) => item.status === "SUBMITTED").length}`,
    "# HELP agrovest_outstanding_incidents Open incidents",
    "# TYPE agrovest_outstanding_incidents gauge",
    `agrovest_outstanding_incidents ${snapshot.incidents.filter((item) => item.status !== "RESOLVED").length}`,
  ];
  return new Response(`${lines.join("\n")}\n`, {
    headers: { "Content-Type": "text/plain; version=0.0.4" },
  });
}
