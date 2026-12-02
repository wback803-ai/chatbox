import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { spawn } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const directory = await mkdtemp(path.join(os.tmpdir(), "futelvo-http-test-"));
const root = path.join(directory, "repo");
await mkdir(path.join(root, "videos"), { recursive: true });
await writeFile(path.join(root, "videos", "http-test.md"), "# FUTELVO HTTP Test\nBrazil vs Serbia\n");
const token = "test-token-".padEnd(40, "x");
const port = 31000 + Math.floor(Math.random() * 20000);
const serverPath = path.join(import.meta.dirname, "server.mjs");
const child = spawn(process.execPath, [serverPath], {
  env: {
    ...process.env,
    FUTELVO_ROOT: root,
    FUTELVO_TRANSPORT: "http",
    FUTELVO_API_TOKEN: token,
    FUTELVO_ALLOWED_ORIGINS: "https://chat.example.test",
    PORT: String(port),
  },
  stdio: ["ignore", "ignore", "pipe"],
});
let stderr = "";
child.stderr.on("data", chunk => { stderr += chunk.toString(); });
const base = `http://127.0.0.1:${port}`;

async function waitForHealth() {
  for (let attempt = 0; attempt < 60; attempt++) {
    if (child.exitCode !== null) throw new Error(`Server exited: ${stderr}`);
    try {
      const response = await fetch(base + "/health");
      if (response.ok) return response;
    } catch {}
    await delay(100);
  }
  throw new Error(`Server did not become healthy: ${stderr}`);
}

try {
  const health = await waitForHealth();
  assert.equal(health.status, 200);
  assert.equal((await health.json()).service, "futelvo-mcp");

  const noToken = await fetch(base + "/mcp", { method: "POST" });
  assert.equal(noToken.status, 401, "Missing bearer token must be rejected");

  const badToken = await fetch(base + "/mcp", {
    method: "POST",
    headers: { authorization: "Bearer incorrect-token" },
  });
  assert.equal(badToken.status, 401, "Invalid bearer token must be rejected");

  const badOrigin = await fetch(base + "/mcp", {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      origin: "https://attacker.example.test",
    },
  });
  assert.equal(badOrigin.status, 403, "Unapproved browser origin must be rejected");

  const allowedOrigin = await fetch(base + "/mcp", {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      origin: "https://chat.example.test",
    },
  });
  assert.notEqual(allowedOrigin.status, 401);
  assert.notEqual(allowedOrigin.status, 403);

  const nativeClient = await fetch(base + "/mcp", {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
  });
  assert.notEqual(nativeClient.status, 401);
  assert.notEqual(nativeClient.status, 403);

  const missingPath = await fetch(base + "/missing");
  assert.equal(missingPath.status, 404);

  console.log("FUTELVO HTTP smoke test: PASS");
  console.log("Health endpoint: PASS");
  console.log("Missing/invalid bearer token: PASS");
  console.log("Origin allowlist and native no-Origin access: PASS");
} finally {
  child.kill("SIGTERM");
  await rm(directory, { recursive: true, force: true });
}
