import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const chatboxRoot = path.resolve(import.meta.dirname, "../..");
const serverPath = path.join(chatboxRoot, "tools", "futelvo-mcp", "server.mjs");
const fixtureRoot = await mkdtemp(path.join(os.tmpdir(), "futelvo-mcp-test-"));

try {
  await mkdir(path.join(fixtureRoot, "videos"), { recursive: true });
  await mkdir(path.join(fixtureRoot, "seasons"), { recursive: true });
  await mkdir(path.join(fixtureRoot, "playlists"), { recursive: true });
  await mkdir(path.join(fixtureRoot, "titles"), { recursive: true });
  await mkdir(path.join(fixtureRoot, "descriptions"), { recursive: true });
  await mkdir(path.join(fixtureRoot, "tags"), { recursive: true });
  await mkdir(path.join(fixtureRoot, "thumbnails"), { recursive: true });

  await writeFile(
    path.join(fixtureRoot, "videos", "smoke-test.md"),
    "# FUTELVO Smoke Test\nBrazil vs Serbia\n",
    "utf8",
  );
  await writeFile(
    path.join(fixtureRoot, "titles", "title-rules.md"),
    "# Title Rules\nFUTELVO football title rules.\n",
    "utf8",
  );
  await writeFile(
    path.join(fixtureRoot, "descriptions", "description-template.md"),
    "# Description Template\nEnjoy the goals? Like, comment, and subscribe to FUTELVO.\n",
    "utf8",
  );
  await writeFile(
    path.join(fixtureRoot, "tags", "tag-template.md"),
    "# Tags\nfifa 23, football, futelvo\n",
    "utf8",
  );
  await writeFile(
    path.join(fixtureRoot, "thumbnails", "thumbnail-spec.md"),
    "# Thumbnail Spec\n16:9, score prominent.\n",
    "utf8",
  );
  await writeFile(
    path.join(fixtureRoot, "videos", "video-template.md"),
    "# Video Template\nmatch, competition, result, format\n",
    "utf8",
  );
  await writeFile(
    path.join(fixtureRoot, "MASTER-CONTENT-INDEX.md"),
    "# FUTELVO Master Content Index\nWorld Cup\n",
    "utf8",
  );

  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [serverPath],
    env: { ...process.env, FUTELVO_ROOT: fixtureRoot },
    cwd: chatboxRoot,
  });

  const client = new Client({
    name: "futelvo-mcp-smoke-test",
    version: "0.1.0",
  });

  try {
    await client.connect(transport);

    const { tools } = await client.listTools();
    const toolNames = tools.map((tool) => tool.name);

    const expected = [
      "futelvo_get_brand",
      "futelvo_get_rules",
      "futelvo_list_content",
      "futelvo_get_content",
      "futelvo_search_content",
    ];

    for (const name of expected) {
      assert.ok(toolNames.includes(name), `Missing MCP tool: ${name}`);
    }

    const brand = await client.callTool({
      name: "futelvo_get_brand",
      arguments: {},
    });
    assert.equal(brand.isError, false);
    assert.match(JSON.stringify(brand), /FUTELVO/);
    assert.match(JSON.stringify(brand), /Where Football Lives/);

    const rules = await client.callTool({
      name: "futelvo_get_rules",
      arguments: {},
    });
    assert.equal(rules.isError, false);
    assert.match(JSON.stringify(rules), /Title Rules/);
    assert.match(JSON.stringify(rules), /Thumbnail Spec/);

    const list = await client.callTool({
      name: "futelvo_list_content",
      arguments: { limit: 10 },
    });
    assert.equal(list.isError, false);
    assert.match(JSON.stringify(list), /videos\\/);

    const content = await client.callTool({
      name: "futelvo_get_content",
      arguments: { path: "videos/smoke-test.md" },
    });
    assert.equal(content.isError, false);
    assert.match(JSON.stringify(content), /Brazil vs Serbia/);

    const search = await client.callTool({
      name: "futelvo_search_content",
      arguments: { query: "World Cup", limit: 10 },
    });
    assert.equal(search.isError, false);
    assert.match(JSON.stringify(search), /MASTER-CONTENT-INDEX.md/);

    let blocked = false;
    try {
      await client.callTool({
        name: "futelvo_get_content",
        arguments: { path: "../package.json" },
      });
    } catch {
      blocked = true;
    }
    assert.equal(blocked, true, "Path traversal should be rejected");

    console.log("FUTELVO MCP smoke test: PASS");
    console.log(`Tools: ${toolNames.join(", ")}`);
    console.log("Read-only fixture calls: PASS");
    console.log("Path traversal protection: PASS");
  } finally {
    await client.close();
  }
} finally {
  await rm(fixtureRoot, { recursive: true, force: true });
}
