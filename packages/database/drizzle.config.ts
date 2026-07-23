import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./packages/database/src/schema.ts",
  out: "./packages/database/drizzle",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "postgresql://agrovest:agrovest_dev@localhost:5432/agrovest",
  },
  migrations: {
    prefix: "timestamp",
    table: "__agrovest_migrations",
    schema: "public",
  },
  strict: true,
  verbose: true,
});
