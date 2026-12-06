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
const baseHeaders = {
  authorization: `Bearer ${token}`,
  "content-type": "application/json",
  accept: "application/json, text/event-stream",
};
const rpc = (id, method, params = {}) => ({
  jsonrpc: "2.0", id, method, params,
});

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

async function postMcp({ headers = {}, body } = {}) {
  return fetch(base + "/mcp", {
    method: "POST",
    headers: { ...baseHeaders, ...headers },
    body: JSON.stringify(body),
  });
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
    body: JSON.stringify(rpc(1, "initialize")),
  });
  assert.equal(badToken.status, 401, "Invalid bearer token must be rejected");

  const oversized = await fetch(base + "/mcp", {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      "content-length": String(1024 * 1024 + 1),
    },
    body: "x".repeat(1024 * 1024 + 1),
  });
  assert.equal(oversized.status, 413, "Oversized MCP request must be rejected");

  const badOrigin = await postMcp({
    headers: { origin: "https://attacker.example.test" },
    body: rpc(1, "initialize"),
  });
  assert.equal(badOrigin.status, 403, "Unapproved browser origin must be rejected");

  const initialize = async origin => {
    const response = await postMcp({
      headers: origin ? { origin } : {},
      body: rpc(1, "initialize", {
        protocolVersion: "2025-03-26",
        capabilities: {},
        clientInfo: { name: "futelvo-http-test", version: "1.0.0" },
      }),
    });
    assert.equal(response.status, 200, `MCP initialize should succeed: ${await response.clone().text()}`);
    const payload = await response.text();
    const data = payload.includes("data: ")
      ? payload.split("\n").find(line => line.startsWith("data: "))?.slice(6)
      : payload;
    const parsed = JSON.parse(data);
    assert.equal(parsed.result?.serverInfo?.name, "futelvo");
    return response;
  };

  const preflight = await fetch(base + "/mcp", {
    method: "OPTIONS",
    headers: {
      origin: "https://chat.example.test",
      "access-control-request-method": "POST",
      "access-control-request-headers": "authorization,content-type,accept,mcp-protocol-version",
    },
  });
  assert.equal(preflight.status, 204, "Allowlisted browser CORS preflight should pass");
  await initialize(undefined); // Native clients do not send Origin.

  const listTools = await postMcp({
    headers: { "mcp-protocol-version": "2025-03-26" },
    body: rpc(2, "tools/list"),
  });
  assert.equal(listTools.status, 200);
  const listText = await listTools.text();
  const listData = listText.includes("data: ")
    ? listText.split("\n").find(line => line.startsWith("data: "))?.slice(6)
    : listText;
  const listPayload = JSON.parse(listData);
  const names = listPayload.result.tools.map(tool => tool.name);
  assert.ok(names.includes("futelvo_get_brand"));
  assert.ok(names.includes("futelvo_get_content"));

  const nativeCall = await postMcp({
    headers: { "mcp-protocol-version": "2025-03-26" },
    body: rpc(3, "tools/call", {
      name: "futelvo_get_content",
      arguments: { path: "videos/http-test.md" },
    }),
  });
  assert.equal(nativeCall.status, 200);
  assert.match(await nativeCall.text(), /Brazil vs Serbia/);

  const missingPath = await fetch(base + "/missing");
  assert.equal(missingPath.status, 404);

  console.log("FUTELVO HTTP smoke test: PASS");
  console.log("Health endpoint: PASS");
  console.log("Missing/invalid bearer token: PASS");\n  console.log("HTTP request body limit: PASS");
  console.log("Origin allowlist, CORS preflight and native no-Origin access: PASS");
  console.log("MCP initialize, tools/list and tools/call: PASS");
} finally {
  child.kill("SIGTERM");
  await rm(directory, { recursive: true, force: true });
}
