import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export interface DatabaseClientOptions {
  connectionString: string;
  maxConnections?: number;
}

export function createDatabaseClient(options: DatabaseClientOptions) {
  const pool = new Pool({
    connectionString: options.connectionString,
    max: options.maxConnections ?? 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    application_name: "adifal-agrovest",
  });
  const database = drizzle(pool, { schema });
  return { database, pool };
}

export type AgrovestDatabase = ReturnType<typeof createDatabaseClient>["database"];

export async function checkDatabaseReadiness(pool: Pool): Promise<{
  ready: boolean;
  latencyMs: number;
}> {
  const started = performance.now();
  await pool.query("select 1 as ready");
  return { ready: true, latencyMs: Math.round(performance.now() - started) };
}
