import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createServer } from "node:http";
import { timingSafeEqual } from "node:crypto";
import { readFile, readdir, realpath, stat } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";

const root = process.env.YITF_ROOT;
if (!root) throw new Error("YITF_ROOT is required");
const rootPath = path.resolve(root);
const APPROVED_ROOTS = ["content","captions","hashtags","analytics","rules","MASTER-CONTENT-INDEX.md","README.md"];
const MAX_FILE_BYTES = 1024 * 1024;
const MAX_FILES = 500;
const MAX_DEPTH = 8;

async function safePath(relativePath) {
  if (typeof relativePath !== "string" || relativePath.length === 0) throw new Error("A relative path is required");
  const normalized = path.normalize(relativePath);
  if (normalized.startsWith("..") || path.isAbsolute(normalized)) throw new Error("Path traversal is not allowed");
  const first = normalized.split(path.sep)[0];
  if (!APPROVED_ROOTS.includes(first)) throw new Error("Path is outside approved YITF areas");
  const full = path.resolve(rootPath, normalized);
  if (full !== rootPath && !full.startsWith(rootPath + path.sep)) throw new Error("Resolved path escapes YITF root");
  const realRoot = await realpath(rootPath);
  const realTarget = await realpath(full);
  if (realTarget !== realRoot && !realTarget.startsWith(realRoot + path.sep)) throw new Error("Symlink path escapes YITF root");
  return realTarget;
}

async function readMarkdown(file) {
  if (!file.endsWith(".md")) throw new Error("Only Markdown files can be read");
  const info = await stat(file);
  if (!info.isFile() || info.size > MAX_FILE_BYTES) throw new Error("File is not a regular Markdown file or exceeds 1 MiB");
  return readFile(file, "utf8");
}

async function walk(dir, out = [], depth = 0) {
  if (depth > MAX_DEPTH) throw new Error("YITF folder nesting limit exceeded");
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full, out, depth + 1);
    else if (entry.isFile() && full.endsWith(".md")) {
      out.push(full);
      if (out.length > MAX_FILES) throw new Error("YITF file listing limit exceeded");
    }
  }
  return out;
}

function createYitfServer() {
  const server = new McpServer({ name: "yitf-mcp", version: "0.2.0" });
  server.tool("yitf_get_brand", "Return the fixed identity of the YITF project.", {}, async () => ({ content: [{ type: "text", text: JSON.stringify({ project: "YITF", meaning: "YouTube • Instagram • TikTok • Facebook", mode: "multi-platform social publishing project", principle: "platform-specific packaging; shared source asset", publishing: "read-only until explicit publishing integrations are approved" }, null, 2) }] }));
  server.tool("yitf_get_platform_rules", "Read current platform-specific rules.", { platform: z.enum(["youtube","instagram","tiktok","facebook"]).optional() }, async ({ platform }) => {
    const targets = platform ? [platform] : ["youtube","instagram","tiktok","facebook"];
    const result = {};
    for (const p of targets) {
      try { result[p] = await readMarkdown(await safePath(path.join("rules", p + ".md"))); }
      catch { result[p] = "No platform rule file exists yet."; }
    }
    return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
  });
  server.tool("yitf_list_content", "List Markdown content records.", { area: z.enum(["content","captions","hashtags","analytics"]).optional() }, async ({ area }) => {
    const areas = area ? [area] : ["content","captions","hashtags","analytics"];
    const files = [];
    for (const a of areas) { try { files.push(...(await walk(await safePath(a))).map(f => path.relative(rootPath, f).split(path.sep).join("/"))); } catch {} }
    return { content: [{ type: "text", text: files.sort().join("\n") || "No Markdown records found." }] };
  });
  server.tool("yitf_get_content", "Read one approved YITF Markdown record.", { path: z.string().min(1) }, async ({ path: relativePath }) => ({ content: [{ type: "text", text: await readMarkdown(await safePath(relativePath)) }] }));
  server.tool("yitf_search_content", "Search approved YITF Markdown records.", { query: z.string().min(1) }, async ({ query }) => {
    const matches = [];
    for (const area of ["content","rules","captions","hashtags","analytics"]) {
      let files = [];
      try { files = await walk(await safePath(area)); } catch {}
      for (const file of files) { const content = await readMarkdown(file); if (content.toLowerCase().includes(query.toLowerCase())) matches.push(path.relative(rootPath, file).split(path.sep).join("/")); }
    }
    return { content: [{ type: "text", text: matches.join("\n") || "No matches found." }] };
  });
  server.tool("yitf_get_posting_matrix", "Return the platform packaging matrix.", { format: z.enum(["video","short","reel","clip"]).optional() }, async ({ format }) => {
    const matrix = { source_asset: "one master media asset", youtube: { primary: "Shorts or long-form", rule: "YouTube-native title/description/tags" }, instagram: { primary: "Reel", rule: "Instagram-native caption/hashtags/cover" }, tiktok: { primary: "Video", rule: "TikTok-native caption/hashtags/cover" }, facebook: { primary: "Page video/Reel", rule: "Facebook-native caption/hashtags/cover" }, format: format ?? "shared-source" };
    return { content: [{ type: "text", text: JSON.stringify(matrix, null, 2) }] };
  });
  return server;
}

if ((process.env.YITF_TRANSPORT ?? "stdio") === "http") {
  const token = process.env.YITF_API_TOKEN;
  if (!token || token.length < 32) throw new Error("YITF_API_TOKEN must be set and at least 32 characters");
  const expected = Buffer.from(`Bearer ${token}`);
  // Browser origins must be explicitly trusted. An empty allowlist rejects
  // every browser Origin while still allowing native clients that omit it.
  const allowedOrigins = new Set(
    (process.env.YITF_ALLOWED_ORIGINS ?? "")
      .split(",")
      .map(value => value.trim())
      .filter(Boolean)
      .map(value => {
        let parsed;
        try { parsed = new URL(value); } catch {
          throw new Error(`Invalid YITF_ALLOWED_ORIGINS entry: ${value}`);
        }
        if (!["http:", "https:"].includes(parsed.protocol) ||
            parsed.username || parsed.password || parsed.pathname !== "/" ||
            parsed.search || parsed.hash) {
          throw new Error(`YITF_ALLOWED_ORIGINS entries must be bare HTTP(S) origins: ${value}`);
        }
        return parsed.origin;
      })
  );
  const httpServer = createServer(async (req, res) => {
    const pathname = new URL(req.url ?? "/", "http://localhost").pathname;
    if (pathname === "/health" && req.method === "GET") {
      res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
      res.end(JSON.stringify({ status: "ok", service: "yitf-mcp" }));
      return;
    }
    if (pathname !== "/mcp") {
      res.writeHead(404, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "Not found" }));
      return;
    }
    const supplied = Buffer.from(req.headers.authorization ?? "");
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
      res.writeHead(401, { "content-type": "application/json", "www-authenticate": "Bearer" });
      res.end(JSON.stringify({ error: "Unauthorized" }));
      return;
    }

    // Mitigate DNS rebinding and cross-site browser access by trusting only
    // explicitly configured browser origins. Native clients may omit Origin.
    const origin = req.headers.origin;
    if (origin !== undefined) {
      let normalizedOrigin;
      try {
        const parsed = new URL(origin);
        if (["http:", "https:"].includes(parsed.protocol) &&
            !parsed.username && !parsed.password) normalizedOrigin = parsed.origin;
      } catch {}
      if (!normalizedOrigin || !allowedOrigins.has(normalizedOrigin)) {
        res.writeHead(403, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: "Forbidden origin" }));
        return;
      }
    }
    try {
      const mcp = createYitfServer();
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
      await mcp.connect(transport);
      await transport.handleRequest(req, res);
    } catch (error) {
      if (!res.headersSent) {
        res.writeHead(500, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: "MCP request failed" }));
      }
    }
  });
  const port = Number(process.env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT must be a valid TCP port");
  httpServer.listen(port, "0.0.0.0");
} else {
  const transport = new StdioServerTransport();
  await createYitfServer().connect(transport);
}
