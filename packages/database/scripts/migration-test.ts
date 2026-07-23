import { readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const migrationDirectory = fileURLToPath(new URL("../drizzle", import.meta.url));
const files = (await readdir(migrationDirectory))
  .filter((file) => file.endsWith(".sql"))
  .sort((left, right) => left.localeCompare(right));

if (files.length === 0) {
  throw new Error("No SQL migrations found. Run pnpm db:generate.");
}

const database = new PGlite();
try {
  for (const file of files) {
    const contents = await readFile(join(migrationDirectory, file), "utf8");
    const statements = contents
      .split("--> statement-breakpoint")
      .map((statement) => statement.trim())
      .filter(Boolean);
    for (const statement of statements) {
      await database.exec(statement);
    }
  }
  const requiredTables = [
    "users",
    "campaigns",
    "contribution_reservations",
    "contributions",
    "journal_entries",
    "journal_lines",
    "audit_events",
    "outbox_events",
    "field_logs",
    "return_calculations",
  ];
  const result = await database.query<{ tablename: string }>(
    "select tablename from pg_tables where schemaname = 'public'",
  );
  const tables = new Set(result.rows.map((row) => row.tablename));
  const missing = requiredTables.filter((table) => !tables.has(table));
  if (missing.length > 0) throw new Error(`Migration missing tables: ${missing.join(", ")}`);
  console.log(`Migration test passed with ${tables.size} public tables.`);
} finally {
  await database.close();
}
