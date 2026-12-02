import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { fileURLToPath } from "node:url";

const token = "yitf-http-test-token-0123456789abcdef";
const root = await mkdtemp(path.join(tmpdir(), "yitf-http-"));
await mkdir(path.join(root, "rules"), { recursive: true });
await mkdir(path.join(root, "content"), { recursive: true });
await writeFile(path.join(root, "rules", "youtube.md"), "# YouTube rules\n");
await writeFile(path.join(root, "content", "youtube.md"), "# YouTube content record\n");

const probe = net.createServer();
await new Promise((resolve, reject) => probe.listen(0, "127.0.0.1", resolve).once("error", reject));
const port = probe.address().port;
await new Promise(resolve => probe.close(resolve));

const serverFile = fileURLToPath(new URL("./server.mjs", import.meta.url));
const child = spawn(process.execPath, [serverFile], {
  cwd: path.dirname(serverFile),
  env: { ...process.env, YITF_ROOT: root, YITF_TRANSPORT: "http", YITF_API_TOKEN: token, YITF_ALLOWED_ORIGINS: `http://127.0.0.1:${port}`, PORT: String(port) },
  stdio: ["ignore", "pipe", "pipe"]
});
let logs = "";
child.stdout.on("data", chunk => { logs += chunk; });
child.stderr.on("data", chunk => { logs += chunk; });
const base = `http://127.0.0.1:${port}`;
const headers = {
  authorization: `Bearer ${token}`,
  origin: `http://127.0.0.1:${port}`,
  "content-type": "application/json",
  accept: "application/json, text/event-stream",
  "mcp-protocol-version": "2025-03-26"
};

async function waitForHealth() {
  for (let i = 0; i < 60; i++) {
    if (child.exitCode !== null) throw new Error(`YITF HTTP server exited early: ${logs}`);
    try {
      const response = await fetch(`${base}/health`);
      if (response.ok) return;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error(`YITF HTTP server did not become healthy: ${logs}`);
}

async function postRpc(body) {
  const response = await fetch(`${base}/mcp`, { method: "POST", headers, body: JSON.stringify(body) });
  const responseText = await response.text();
  assert.equal(response.status, 200, `MCP status ${response.status}: ${responseText}`);

  // Streamable HTTP may return a Server-Sent Events stream rather than a
  // single application/json document. Extract the JSON-RPC payload from its
  // data: fields, while retaining compatibility with JSON responses.
  if (response.headers.get("content-type")?.includes("text/event-stream")) {
    const data = responseText
      .split(/\r?\n/)
      .filter(line => line.startsWith("data:"))
      .map(line => line.slice(5).trim())
      .filter(Boolean);
    assert.ok(data.length > 0, `SSE response contained no data payload: ${responseText}`);
    const messages = data.map(payload => JSON.parse(payload));
    return messages.find(message => message.id === body.id) ?? messages[0];
  }

  return JSON.parse(responseText);
}

try {
  await waitForHealth();

  const health = await fetch(`${base}/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: "ok", service: "yitf-mcp" });

  const unauthorized = await fetch(`${base}/mcp`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: "{}"
  });
  assert.equal(unauthorized.status, 401, "MCP endpoint must reject unauthenticated requests");

  const forbiddenOrigin = await fetch(`${base}/mcp`, {
    method: "POST",
    headers: { ...headers, origin: "https://attacker.example" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 99, method: "tools/list", params: {} })
  });
  assert.equal(forbiddenOrigin.status, 403, "MCP endpoint must reject cross-origin requests");

  const missingRoute = await fetch(`${base}/unknown`);
  assert.equal(missingRoute.status, 404);

  const initialized = await postRpc({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "yitf-http-integration-test", version: "1.0.0" }
    }
  });
  assert.equal(initialized.result?.serverInfo?.name, "yitf-mcp");

  await fetch(`${base}/mcp`, {
    method: "POST",
    headers,
    body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" })
  });

  const listed = await postRpc({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} });
  const toolNames = listed.result?.tools?.map(tool => tool.name) ?? [];
  assert.deepEqual(toolNames.sort(), [
    "yitf_get_brand",
    "yitf_get_content",
    "yitf_get_platform_rules",
    "yitf_get_posting_matrix",
    "yitf_list_content",
    "yitf_search_content"
  ].sort());

  const brand = await postRpc({
    jsonrpc: "2.0",
    id: 3,
    method: "tools/call",
    params: { name: "yitf_get_brand", arguments: {} }
  });
  assert.match(brand.result?.content?.[0]?.text ?? "", /"project": "YITF"/);

  const rules = await postRpc({
    jsonrpc: "2.0",
    id: 4,
    method: "tools/call",
    params: { name: "yitf_get_platform_rules", arguments: { platform: "youtube" } }
  });
  assert.match(rules.result?.content?.[0]?.text ?? "", /YouTube rules/);

  const records = await postRpc({
    jsonrpc: "2.0",
    id: 5,
    method: "tools/call",
    params: { name: "yitf_list_content", arguments: { area: "content" } }
  });
  assert.match(records.result?.content?.[0]?.text ?? "", /content\/youtube\.md/);

  const content = await postRpc({
    jsonrpc: "2.0",
    id: 6,
    method: "tools/call",
    params: { name: "yitf_get_content", arguments: { path: "rules/youtube.md" } }
  });
  assert.match(content.result?.content?.[0]?.text ?? "", /YouTube rules/);

  const search = await postRpc({
    jsonrpc: "2.0",
    id: 7,
    method: "tools/call",
    params: { name: "yitf_search_content", arguments: { query: "YouTube rules" } }
  });
  assert.match(search.result?.content?.[0]?.text ?? "", /rules\/youtube\.md/);

  const matrix = await postRpc({
    jsonrpc: "2.0",
    id: 8,
    method: "tools/call",
    params: { name: "yitf_get_posting_matrix", arguments: { format: "short" } }
  });
  assert.match(matrix.result?.content?.[0]?.text ?? "", /"format": "short"/);

  const traversal = await postRpc({
    jsonrpc: "2.0",
    id: 9,
    method: "tools/call",
    params: { name: "yitf_get_content", arguments: { path: "../package.json" } }
  });
  assert.ok(traversal.result?.isError || traversal.error, "path traversal must be rejected");

  console.log("YITF HTTP integration tests passed.");
} finally {
  child.kill("SIGTERM");
  await new Promise(resolve => child.once("exit", resolve));
  await rm(root, { recursive: true, force: true });
}
