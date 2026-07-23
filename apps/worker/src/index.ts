import { Worker } from "bullmq";
import IORedis from "ioredis";
import { getConfig } from "@agrovest/config";
import { createDatabaseClient, PostgresWorkflowRepository } from "@agrovest/database";

const configuration = getConfig();
const connection = new IORedis(configuration.REDIS_URL, {
  maxRetriesPerRequest: null,
  enableReadyCheck: true,
});
const { database, pool } = createDatabaseClient({
  connectionString: configuration.DATABASE_URL,
  maxConnections: 4,
});
const repository = new PostgresWorkflowRepository(database);

const workers = [
  new Worker(
    "agrovest-reservations",
    async (job) => {
      if (job.name !== "expire-reservations") return { ignored: true };
      const count = await repository.expireReservations(new Date());
      return { expired: count };
    },
    { connection, concurrency: 1 },
  ),
  new Worker(
    "agrovest-notifications",
    async (job) => {
      console.log(
        JSON.stringify({
          level: "info",
          event: "notification_job_processed",
          jobId: job.id,
          name: job.name,
        }),
      );
      return { delivered: true };
    },
    { connection, concurrency: 5 },
  ),
  new Worker(
    "agrovest-reports",
    async (job) => {
      console.log(
        JSON.stringify({
          level: "info",
          event: "report_job_processed",
          jobId: job.id,
          name: job.name,
        }),
      );
      return { generated: true };
    },
    { connection, concurrency: 2 },
  ),
];

for (const worker of workers) {
  worker.on("failed", (job, error) => {
    console.error(
      JSON.stringify({
        level: "error",
        event: "background_job_failed",
        queue: worker.name,
        jobId: job?.id,
        message: error.message,
      }),
    );
  });
}

async function shutdown(signal: string): Promise<void> {
  console.log(JSON.stringify({ level: "info", event: "worker_shutdown", signal }));
  await Promise.all(workers.map((worker) => worker.close()));
  await connection.quit();
  await pool.end();
  process.exit(0);
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));

console.log(
  JSON.stringify({
    level: "info",
    event: "worker_started",
    queues: workers.map((worker) => worker.name),
  }),
);
