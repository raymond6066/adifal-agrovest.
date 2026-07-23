const baseUrl = process.env.APP_URL ?? "http://localhost:3000";
const endpoints = ["/api/health", "/api/readiness", "/api/campaigns", "/api/openapi"];

for (const endpoint of endpoints) {
  const response = await fetch(`${baseUrl}${endpoint}`);
  if (!response.ok) {
    throw new Error(`${endpoint} returned ${response.status}.`);
  }
  console.log(`${endpoint}: ${response.status}`);
}

export {};
