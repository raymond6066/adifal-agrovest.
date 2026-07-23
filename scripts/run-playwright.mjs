import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const repositoryRoot = fileURLToPath(new URL("../", import.meta.url));
const serverEntry = path.join(
  repositoryRoot,
  "apps",
  "web",
  ".next",
  "standalone",
  "apps",
  "web",
  "server.js",
);
const playwrightEntry = path.join(repositoryRoot, "node_modules", "@playwright", "test", "cli.js");
const testEnvironment = {
  ...process.env,
  APP_URL: "http://127.0.0.1:3000",
  AUTH_SECRET: "test-secret-with-at-least-thirty-two-characters",
  DEMO_FIXTURE_MODE: "true",
  DEMO_MODE: "true",
  E2E_TEST_MODE: "true",
  HOSTNAME: "0.0.0.0",
  NEXT_PUBLIC_DEMO_MODE: "true",
  PLATFORM_MODE: "DEMO",
  PORT: "3000",
};

const server = spawn(process.execPath, [serverEntry], {
  cwd: repositoryRoot,
  env: testEnvironment,
  stdio: "inherit",
  windowsHide: true,
});

function stopServer() {
  if (!server.pid || server.exitCode !== null) return;
  if (process.platform === "win32") {
    if (!server.kill("SIGKILL")) {
      spawnSync("taskkill.exe", ["/PID", String(server.pid), "/T", "/F"], {
        stdio: "ignore",
        windowsHide: true,
      });
    }
  } else {
    server.kill("SIGTERM");
  }
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    stopServer();
    process.exitCode = 1;
  });
}

async function waitForHealth() {
  const deadline = Date.now() + 180_000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      throw new Error(`The standalone web server exited with code ${server.exitCode}.`);
    }
    try {
      const response = await fetch("http://127.0.0.1:3000/api/health");
      if (response.ok) return;
    } catch {
      // The server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("Timed out waiting for the standalone web server.");
}

try {
  await waitForHealth();
  const runner = spawn(process.execPath, [playwrightEntry, "test", ...process.argv.slice(2)], {
    cwd: repositoryRoot,
    env: testEnvironment,
    stdio: "inherit",
    windowsHide: true,
  });
  const exitCode = await new Promise((resolve, reject) => {
    runner.once("error", reject);
    runner.once("exit", (code, signal) => {
      resolve(code ?? (signal ? 1 : 0));
    });
  });
  process.exitCode = exitCode;
} finally {
  stopServer();
}
