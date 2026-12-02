import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { readFile, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { z } from "zod";

const ROOT = process.env.FUTELVO_ROOT
  ? path.resolve(process.env.FUTELVO_ROOT)
  : null;

const server = new McpServer({
  name: "futelvo",
  version: "0.1.0",
});

function requireRoot() {
  if (!ROOT) {
    throw new Error("FUTELVO_ROOT is not set. Point it to the local futelvo-youtube checkout.");
  }
  if (!existsSync(ROOT)) {
    throw new Error(`FUTELVO_ROOT does not exist: ${ROOT}`);
  }
  return ROOT;
}

const APPROVED_READ_ROOTS = [
  "videos",
  "seasons",
  "playlists",
  "titles",
  "descriptions",
  "tags",
  "thumbnails",
  "MASTER-CONTENT-INDEX.md",
];

function safePath(relativePath) {
  const root = requireRoot();
  const normalized = relativePath.replaceAll("\\", "/").replace(/^\\/+/, "");
  const resolved = path.resolve(root, normalized);
  if (resolved !== root && !resolved.startsWith(root + path.sep)) {
    throw new Error("Path escapes FUTELVO_ROOT.");
  }
  const allowed = APPROVED_READ_ROOTS.some((allowedRoot) =>
    normalized === allowedRoot || normalized.startsWith(allowedRoot + "/")
  );
  if (!allowed) {
    throw new Error("Path is outside the approved FUTELVO read-only areas.");
  }
  return resolved;
}

async function readText(relativePath) {
  return readFile(safePath(relativePath), "utf8");
}

server.registerTool(
  "futelvo_get_brand",
  {
    description: "Return the current FUTELVO brand rules. Read-only.",
    inputSchema: {},
  },
  async () => ({
    content: [{
      type: "text",
      text: JSON.stringify({
        channel: "FUTELVO",
        handle: "@FUTELVO",
        slogan: "Where Football Lives.",
        identity: ["Football", "Gaming", "Highlights", "Shorts"],
        colors: ["Black", "White", "Electric Green", "Gold"],
      }, null, 2),
    }],
  }),
);

server.registerTool(
  "futelvo_get_rules",
  {
    description: "Read the current title, description, tag, thumbnail and content rules from the FUTELVO repository.",
    inputSchema: {},
  },
  async () => {
    const files = [
      "titles/title-rules.md",
      "descriptions/description-template.md",
      "tags/tag-template.md",
      "thumbnails/thumbnail-spec.md",
      "videos/video-template.md",
      "MASTER-CONTENT-INDEX.md",
    ];
    const chunks = [];
    for (const file of files) {
      try {
        chunks.push(`## ${file}\n${await readText(file)}`);
      } catch {
        chunks.push(`## ${file}\n[not found]`);
      }
    }
    return { content: [{ type: "text", text: chunks.join("\n\n") }] };
  },
);

server.registerTool(
  "futelvo_list_content",
  {
    description: "List Markdown content records in the approved FUTELVO content folders. Read-only.",
    inputSchema: {
      limit: z.number().int().min(1).max(200).default(50),
    },
  },
  async ({ limit }) => {
    const root = requireRoot();
    const folders = ["videos", "seasons", "playlists"];
    const results = [];
    for (const folder of folders) {
      const dir = path.join(root, folder);
      if (!existsSync(dir)) continue;
      const entries = await readdir(dir, { recursive: true });
      for (const entry of entries) {
        if (typeof entry === "string" && entry.endsWith(".md") && !entry.endsWith("/README.md")) {
          results.push(path.posix.join(folder, entry.replaceAll(path.sep, "/")));
        }
        if (results.length >= limit) break;
      }
      if (results.length >= limit) break;
    }
    return { content: [{ type: "text", text: JSON.stringify(results.slice(0, limit), null, 2) }] };
  },
);

server.registerTool(
  "futelvo_get_content",
  {
    description: "Read one approved FUTELVO Markdown record by repository-relative path. Read-only.",
    inputSchema: {
      path: z.string().min(1),
    },
  },
  async ({ path: relativePath }) => ({
    content: [{ type: "text", text: await readText(relativePath) }],
  }),
);

server.registerTool(
  "futelvo_search_content",
  {
    description: "Search approved FUTELVO Markdown records for a text query. Read-only.",
    inputSchema: {
      query: z.string().min(1),
      limit: z.number().int().min(1).max(100).default(20),
    },
  },
  async ({ query, limit }) => {
    const root = requireRoot();
    const matches = [];
    const folders = ["videos", "seasons", "playlists", "titles", "descriptions", "tags", "thumbnails"];
    const needle = query.toLowerCase();

    async function walk(dir, relativeDir) {
      if (matches.length >= limit || !existsSync(dir)) return;
      for (const entry of await readdir(dir, { withFileTypes: true })) {
        if (matches.length >= limit) return;
        const full = path.join(dir, entry.name);
        const rel = path.posix.join(relativeDir, entry.name);
        if (entry.isDirectory()) {
          await walk(full, rel);
        } else if (entry.isFile() && entry.name.endsWith(".md")) {
          const text = await readFile(full, "utf8");
          const index = text.toLowerCase().indexOf(needle);
          if (index !== -1) {
            const start = Math.max(0, index - 160);
            const end = Math.min(text.length, index + query.length + 240);
            matches.push({ path: rel, excerpt: text.slice(start, end).replace(/\s+/g, " ") });
          }
        }
      }
    }

    for (const folder of folders) {
      await walk(path.join(root, folder), folder);
      if (matches.length >= limit) break;
    }

    return { content: [{ type: "text", text: JSON.stringify(matches, null, 2) }] };
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
