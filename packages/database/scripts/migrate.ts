import { migrate } from "drizzle-orm/node-postgres/migrator";
import { fileURLToPath } from "node:url";
import { createDatabaseClient } from "../src/client";

const connectionString =
  process.env.DATABASE_URL ?? "postgresql://agrovest:agrovest_dev@localhost:5432/agrovest";
const { database, pool } = createDatabaseClient({ connectionString, maxConnections: 2 });

try {
  await migrate(database, {
    migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)),
  });
  console.log("ADIFAL AGROVEST database migrations completed.");
} finally {
  await pool.end();
}
