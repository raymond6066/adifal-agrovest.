import { getConfig } from "@agrovest/config";
import { checkDatabaseReadiness, createDatabaseClient } from "@agrovest/database";

export const dynamic = "force-dynamic";

export async function GET() {
  const configuration = getConfig();
  if (configuration.DEMO_FIXTURE_MODE) {
    return Response.json({
      status: "ready",
      database: "fixture-mode",
      timestamp: new Date().toISOString(),
    });
  }
  const { pool } = createDatabaseClient({
    connectionString: configuration.DATABASE_URL,
    maxConnections: 1,
  });
  try {
    const database = await checkDatabaseReadiness(pool);
    return Response.json({ status: "ready", database, timestamp: new Date().toISOString() });
  } catch {
    return Response.json({ status: "not-ready", requestId: crypto.randomUUID() }, { status: 503 });
  } finally {
    await pool.end();
  }
}
