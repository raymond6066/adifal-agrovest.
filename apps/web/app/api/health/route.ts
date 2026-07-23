export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({
    status: "ok",
    service: "adifal-agrovest-web",
    timestamp: new Date().toISOString(),
  });
}
