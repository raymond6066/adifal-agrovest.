const commandNames = [
  "reserve-contribution",
  "settle-contribution",
  "submit-kyc",
  "review-kyc",
  "approve-campaign-stage",
  "publish-campaign",
  "submit-field-log",
  "approve-progress-update",
  "publish-progress-update",
  "report-incident",
  "record-harvest",
  "reconcile-sale",
  "calculate-returns",
  "approve-distribution",
  "execute-payout",
  "fail-campaign-refund",
  "support-ticket",
] as const;

export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const paths: Record<string, unknown> = {
    "/api/health": {
      get: { summary: "Liveness", responses: { "200": { description: "Web process is alive" } } },
    },
    "/api/readiness": {
      get: {
        summary: "Readiness",
        responses: {
          "200": { description: "Dependencies are ready" },
          "503": { description: "Dependency unavailable" },
        },
      },
    },
    "/api/campaigns": {
      get: {
        summary: "Paginated public campaign catalogue",
        responses: { "200": { description: "Campaign page" } },
      },
    },
    "/api/uploads": {
      post: {
        summary: "Validate, scan and store a private upload",
        security: [{ sessionCookie: [] }],
        responses: { "201": { description: "Object stored" } },
      },
    },
    "/api/webhooks/mock-payment": {
      post: {
        summary: "Signed idempotent local payment webhook",
        responses: { "200": { description: "Settlement processed or replay acknowledged" } },
      },
    },
  };
  for (const command of commandNames) {
    paths[`/api/commands/${command}`] = {
      post: {
        operationId: command.replaceAll("-", "_"),
        summary: command.replaceAll("-", " "),
        security: [{ sessionCookie: [] }],
        parameters: [
          {
            in: "header",
            name: "Idempotency-Key",
            required: ["reserve-contribution", "settle-contribution", "submit-field-log"].includes(
              command,
            ),
            schema: { type: "string" },
          },
        ],
        requestBody: {
          required: true,
          content: { "application/json": { schema: { type: "object" } } },
        },
        responses: {
          "200": { description: "Command completed" },
          "401": { description: "Authentication required" },
          "403": { description: "Permission denied" },
          "409": { description: "State or concurrency conflict" },
          "422": { description: "Validation failed" },
        },
      },
    };
  }
  return Response.json({
    openapi: "3.1.0",
    info: {
      title: "ADIFAL AGROVEST API",
      version: "1.0.0",
      description:
        "Explicit domain commands for fractional agricultural crowdfunding, operations, compliance and finance.",
    },
    servers: [{ url: origin }],
    paths,
    components: {
      securitySchemes: {
        sessionCookie: { type: "apiKey", in: "cookie", name: "agrovest_session" },
      },
      schemas: {
        Error: {
          type: "object",
          required: ["error"],
          properties: {
            error: {
              type: "object",
              required: ["code", "message", "requestId"],
              properties: {
                code: { type: "string" },
                message: { type: "string" },
                requestId: { type: "string" },
              },
            },
          },
        },
      },
    },
  });
}
