import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createServer } from "node:http";
import { timingSafeEqual } from "node:crypto";
import { readFile, readdir, realpath, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { z } from "zod";

const ROOT = process.env.FUTELVO_ROOT ? path.resolve(process.env.FUTELVO_ROOT) : null;
const APPROVED_READ_ROOTS = [
  "videos", "seasons", "playlists", "titles", "descriptions", "tags",
  "thumbnails", "MASTER-CONTENT-INDEX.md",
];
const MAX_FILE_BYTES = 1024 * 1024;
const MAX_FILES = 500;
const MAX_DEPTH = 8;

function requireRoot() {
  if (!ROOT) throw new Error("FUTELVO_ROOT is not set.");
  if (!existsSync(ROOT)) throw new Error("FUTELVO_ROOT does not exist.");
  return ROOT;
}

async function safePath(relativePath) {
  if (typeof relativePath !== "string" || !relativePath.trim()) {
    throw new Error("A repository-relative path is required.");
  }
  const normalized = relativePath.replaceAll("\\", "/");
  if (normalized.startsWith("/") || normalized.split("/").some(part => part === ".." || part === ".")) {
    throw new Error("Path traversal is not allowed.");
  }
  const allowed = APPROVED_READ_ROOTS.some(root =>
    normalized === root || normalized.startsWith(root + "/")
  );
  if (!allowed) throw new Error("Path is outside approved FUTELVO read-only areas.");
  const root = requireRoot();
  const full = path.resolve(root, normalized);
  if (full !== root && !full.startsWith(root + path.sep)) {
    throw new Error("Resolved path escapes FUTELVO_ROOT.");
  }
  const realRoot = await realpath(root);
  const realTarget = await realpath(full);
  if (realTarget !== realRoot && !realTarget.startsWith(realRoot + path.sep)) {
    throw new Error("Symlink path escapes FUTELVO_ROOT.");
  }
  return realTarget;
}

async function readText(relativePath) {
  if (!relativePath.endsWith(".md")) throw new Error("Only Markdown files can be read.");
  const file = await safePath(relativePath);
  const info = await stat(file);
  if (!info.isFile() || info.size > MAX_FILE_BYTES) {
    throw new Error("File is not a regular Markdown file or exceeds 1 MiB.");
  }
  return readFile(file, "utf8");
}

async function walk(dir, out = [], depth = 0) {
  if (depth > MAX_DEPTH) throw new Error("FUTELVO folder nesting limit exceeded.");
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full, out, depth + 1);
    else if (entry.isFile() && entry.name.endsWith(".md")) {
      out.push(full);
      if (out.length > MAX_FILES) throw new Error("FUTELVO file listing limit exceeded.");
    }
  }
  return out;
}

function createFutelvoServer() {
  const server = new McpServer({ name: "futelvo", version: "0.2.0" });

  server.registerTool("futelvo_get_brand", {
    description: "Return the current FUTELVO brand rules. Read-only.",
    inputSchema: {},
  }, async () => ({
    content: [{ type: "text", text: JSON.stringify({
      channel: "FUTELVO",
      handle: "@FUTELVO",
      slogan: "Where Football Lives.",
      identity: ["Football", "Gaming", "Highlights", "Shorts"],
      colors: ["Black", "White", "Electric Green", "Gold"],
    }, null, 2) }],
  }));

  server.registerTool("futelvo_get_rules", {
    description: "Read current title, description, tag, thumbnail and content rules. Read-only.",
    inputSchema: {},
  }, async () => {
    const files = [
      "titles/title-rules.md", "descriptions/description-template.md",
      "tags/tag-template.md", "thumbnails/thumbnail-spec.md",
      "videos/video-template.md", "MASTER-CONTENT-INDEX.md",
    ];
    const chunks = [];
    for (const file of files) {
      try { chunks.push(`## ${file}\n${await readText(file)}`); }
      catch { chunks.push(`## ${file}\n[not found]`); }
    }
    return { content: [{ type: "text", text: chunks.join("\n\n") }] };
  });

  server.registerTool("futelvo_list_content", {
    description: "List Markdown content records in approved FUTELVO folders. Read-only.",
    inputSchema: { limit: z.number().int().min(1).max(200).default(50) },
  }, async ({ limit }) => {
    const root = requireRoot();
    const results = [];
    for (const folder of ["videos", "seasons", "playlists"]) {
      const dir = path.join(root, folder);
      try {
        const files = await walk(await safePath(folder));
        for (const file of files) {
          results.push(path.relative(root, file).split(path.sep).join("/"));
          if (results.length >= limit) break;
        }
      } catch (error) {
        if (error?.code !== "ENOENT") throw error;
      }
      if (results.length >= limit) break;
    }
    return { content: [{ type: "text", text: JSON.stringify(results, null, 2) }] };
  });

  server.registerTool("futelvo_get_content", {
    description: "Read one approved FUTELVO Markdown record. Read-only.",
    inputSchema: { path: z.string().min(1) },
  }, async ({ path: relativePath }) => ({
    content: [{ type: "text", text: await readText(relativePath) }],
  }));

  server.registerTool("futelvo_search_content", {
    description: "Search approved FUTELVO Markdown records. Read-only.",
    inputSchema: {
      query: z.string().min(1),
      limit: z.number().int().min(1).max(100).default(20),
    },
  }, async ({ query, limit }) => {
    const root = requireRoot();
    const matches = [];
    const searchableFiles = ["MASTER-CONTENT-INDEX.md"];
    for (const folder of ["videos", "seasons", "playlists", "titles", "descriptions", "tags", "thumbnails"]) {
      let files = [];
      try { files = await walk(await safePath(folder)); }
      catch (error) { if (error?.code !== "ENOENT") throw error; }
      for (const file of files) {
        const relative = path.relative(root, file).split(path.sep).join("/");
        const body = await readText(relative);
        const index = body.toLowerCase().indexOf(query.toLowerCase());
        if (index !== -1) {
          matches.push({
            path: relative,
            excerpt: body.slice(Math.max(0, index - 160), Math.min(body.length, index + query.length + 240)).replace(/\s+/g, " "),
          });
          if (matches.length >= limit) break;
        }
      }
      if (matches.length >= limit) break;
      searchableFiles.push(...files.map(file => path.relative(root, file).split(path.sep).join("/")));
    }
    for (const relative of searchableFiles) {
      if (matches.length >= limit) break;
      const body = await readText(relative);
      const index = body.toLowerCase().indexOf(query.toLowerCase());
      if (index !== -1) {
        matches.push({
          path: relative,
          excerpt: body.slice(Math.max(0, index - 160), Math.min(body.length, index + query.length + 240)).replace(/\\s+/g, " "),
        });
      }
    }
    return { content: [{ type: "text", text: JSON.stringify(matches, null, 2) }] };
  });

  return server;
}

if ((process.env.FUTELVO_TRANSPORT ?? "stdio") === "http") {
  const token = process.env.FUTELVO_API_TOKEN;
  if (!token || token.length < 32) {
    throw new Error("FUTELVO_API_TOKEN must be set and at least 32 characters.");
  }
  const expected = Buffer.from(`Bearer ${token}`);
  const allowedOrigins = new Set(
    (process.env.FUTELVO_ALLOWED_ORIGINS ?? "").split(",").map(value => value.trim()).filter(Boolean).map(value => {
      let parsed;
      try { parsed = new URL(value); } catch { throw new Error("Invalid FUTELVO_ALLOWED_ORIGINS entry."); }
      if (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password ||
          parsed.pathname !== "/" || parsed.search || parsed.hash) {
        throw new Error("FUTELVO_ALLOWED_ORIGINS must contain bare HTTP(S) origins.");
      }
      return parsed.origin;
    }),
  );

  const mcp = createFutelvoServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  await mcp.connect(transport);

  const httpServer = createServer(async (req, res) => {
    const pathname = new URL(req.url ?? "/", "http://localhost").pathname;
    const origin = req.headers.origin;
    let normalizedOrigin;
    if (origin !== undefined) {
      try {
        const parsed = new URL(origin);
        if (["http:", "https:"].includes(parsed.protocol) && !parsed.username && !parsed.password) normalizedOrigin = parsed.origin;
      } catch {}
      if (!normalizedOrigin || !allowedOrigins.has(normalizedOrigin)) {
        res.writeHead(403, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: "Forbidden origin" }));
        return;
      }
      res.setHeader("access-control-allow-origin", normalizedOrigin);
      res.setHeader("vary", "Origin");
    }
    if (pathname === "/mcp" && req.method === "OPTIONS") {
      const requestedHeaders = (req.headers["access-control-request-headers"] ?? "").split(",").map(value => value.trim().toLowerCase()).filter(Boolean);
      const permittedHeaders = new Set(["authorization", "content-type", "accept", "mcp-protocol-version"]);
      if (requestedHeaders.some(header => !permittedHeaders.has(header))) {
        res.writeHead(400, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: "Unsupported preflight header" }));
        return;
      }
      res.writeHead(204, {
        "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
        "access-control-allow-headers": "Authorization, Content-Type, Accept, MCP-Protocol-Version",
        "access-control-max-age": "600",
      });
      res.end();
      return;
    }
    if (pathname === "/health" && req.method === "GET") {
      res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
      res.end(JSON.stringify({ status: "ok", service: "futelvo-mcp" }));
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

    try {
      await transport.handleRequest(req, res);
    } catch {
      if (!res.headersSent) {
        res.writeHead(500, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: "MCP request failed" }));
      }
    }
  });

  const port = Number(process.env.PORT ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT must be a valid TCP port.");
  httpServer.listen(port, "0.0.0.0");
} else {
  await createFutelvoServer().connect(new StdioServerTransport());
}
