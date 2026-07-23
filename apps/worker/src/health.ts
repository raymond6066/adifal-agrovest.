import IORedis from "ioredis";

const redisUrl = process.env.REDIS_URL ?? "redis://localhost:6379";
const connection = new IORedis(redisUrl, {
  lazyConnect: true,
  maxRetriesPerRequest: 1,
  connectTimeout: 2_000,
});

try {
  await connection.connect();
  const response = await connection.ping();
  if (response !== "PONG") process.exitCode = 1;
} catch {
  process.exitCode = 1;
} finally {
  connection.disconnect();
}
