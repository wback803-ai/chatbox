
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createServer } from "node:http";
import { execFile } from "node:child_process";
import { timingSafeEqual } from "node:crypto";
import { readFile, readdir, realpath, stat, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { promisify } from "node:util";
import path from "node:path";
import { z } from "zod/v3";

const execFileAsync = promisify(execFile);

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

const MAX_FILE_BYTES = 1024 * 1024;
const MAX_FILES = 500;
const MAX_DEPTH = 8;
const MAX_HTTP_BODY_BYTES = 1024 * 1024;

const DEFAULT_CONTENT_REPO =
  "https://github.com/wback803-ai/futelvo-youtube.git";

const DEFAULT_REMOTE_CONTENT_ROOT =
  "/opt/render/project/src/futelvo-youtube";

async function resolveFutelvoRoot() {
  const configuredRoot = process.env.FUTELVO_ROOT
    ? path.resolve(process.env.FUTELVO_ROOT)
    : null;

  if (configuredRoot && existsSync(configuredRoot)) {
    return configuredRoot;
  }

  const configuredRepoUrl =
    process.env.FUTELVO_CONTENT_REPO?.trim() ?? "";

  const tokenFile =
    process.env.FUTELVO_GITHUB_TOKEN_FILE ??
    "/etc/secrets/futelvo-github-token";

  let token = process.env.FUTELVO_GITHUB_TOKEN?.trim() ?? "";

  if (!token && existsSync(tokenFile)) {
    token = (await readFile(tokenFile, "utf8")).trim();
  }

  const shouldProvision = Boolean(configuredRepoUrl || token);

  if (!shouldProvision) {
    return configuredRoot ?? null;
  }

  if (!token) {
    throw new Error(
      "Remote FUTELVO content provisioning requires a GitHub token."
    );
  }

  const repoUrl = configuredRepoUrl || DEFAULT_CONTENT_REPO;

  let parsedRepoUrl;

  try {
    parsedRepoUrl = new URL(repoUrl);
  } catch {
    throw new Error(
      "FUTELVO_CONTENT_REPO must be the approved private FUTELVO repository URL."
    );
  }

  if (
    parsedRepoUrl.protocol !== "https:" ||
    parsedRepoUrl.hostname !== "github.com" ||
    parsedRepoUrl.username ||
    parsedRepoUrl.password ||
    parsedRepoUrl.pathname !== "/wback803-ai/futelvo-youtube.git" ||
    parsedRepoUrl.search ||
    parsedRepoUrl.hash
  ) {
    throw new Error(
      "FUTELVO_CONTENT_REPO must be exactly https://github.com/wback803-ai/futelvo-youtube.git."
    );
  }

  const destination =
    configuredRoot ??
    path.resolve(
      process.env.FUTELVO_REMOTE_CONTENT_ROOT ??
      DEFAULT_REMOTE_CONTENT_ROOT
    );

  if (existsSync(destination)) {
    const gitDirectory = path.join(destination, ".git");

    if (!existsSync(gitDirectory)) {
      throw new Error(
        "FUTELVO content destination exists but is not a Git repository."
      );
    }

    let existingOrigin;

    try {
      const result = await execFileAsync(
        "git",
        ["-C", destination, "remote", "get-url", "origin"],
        { timeout: 10000, maxBuffer: 64 * 1024 }
      );

      existingOrigin = result.stdout.trim();
    } catch {
      throw new Error(
        "Unable to verify the existing FUTELVO repository origin."
      );
    }

    if (existingOrigin !== repoUrl) {
      throw new Error(
        "Existing FUTELVO content directory points to an unapproved Git repository."
      );
    }

    return destination;
  }

  await mkdir(path.dirname(destination), { recursive: true });

  const basic = Buffer.from(`x-access-token:${token}`).toString("base64");

  const existingGitConfigCount = Number(
    process.env.GIT_CONFIG_COUNT ?? 0
  );

  if (
    !Number.isSafeInteger(existingGitConfigCount) ||
    existingGitConfigCount < 0
  ) {
    throw new Error(
      "GIT_CONFIG_COUNT must be a non-negative safe integer."
    );
  }

  const gitEnv = {
    ...process.env,
    GIT_CONFIG_COUNT: String(existingGitConfigCount + 1),
    [`GIT_CONFIG_KEY_${existingGitConfigCount}`]:
      "http.https://github.com/wback803-ai/futelvo-youtube.git.extraheader",
    [`GIT_CONFIG_VALUE_${existingGitConfigCount}`]:
      `Authorization: Basic ${basic}`,
  };

  try {
    await execFileAsync(
      "git",
      [
        "clone",
        "--depth",
        "1",
        "--single-branch",
        repoUrl,
        destination,
      ],
      {
        env: gitEnv,
        maxBuffer: 1024 * 1024,
        timeout: 120000,
      }
    );
  } catch (error) {
    throw new Error(
      `Failed to provision private FUTELVO content repository (exit ${error?.code ?? "unknown"}).`
    );
  }

  return destination;
}

const ROOT = await resolveFutelvoRoot();

function requireRoot() {
  if (!ROOT) {
    throw new Error("FUTELVO_ROOT is not set.");
  }

  if (!existsSync(ROOT)) {
    throw new Error("FUTELVO_ROOT does not exist.");
  }

  return ROOT;
}

async function safePath(relativePath) {
  if (
    typeof relativePath !== "string" ||
    !relativePath.trim()
  ) {
    throw new Error("A repository-relative path is required.");
  }

  const normalized = relativePath.replaceAll("\\", "/");

  if (
    normalized.startsWith("/") ||
    normalized.split("/").some(
      part => part === ".." || part === "."
    )
  ) {
    throw new Error("Path traversal is not allowed.");
  }

  const allowed = APPROVED_READ_ROOTS.some(
    root =>
      normalized === root ||
      normalized.startsWith(root + "/")
  );

  if (!allowed) {
    throw new Error(
      "Path is outside approved FUTELVO read-only areas."
    );
  }

  const root = requireRoot();
  const full = path.resolve(root, normalized);

  if (
    full !== root &&
    !full.startsWith(root + path.sep)
  ) {
    throw new Error("Resolved path escapes FUTELVO_ROOT.");
  }

  const realRoot = await realpath(root);
  const realTarget = await realpath(full);

  if (
    realTarget !== realRoot &&
    !realTarget.startsWith(realRoot + path.sep)
  ) {
    throw new Error("Symlink path escapes FUTELVO_ROOT.");
  }

  return realTarget;
}

async function readText(relativePath) {
  if (
    typeof relativePath !== "string" ||
    !relativePath.endsWith(".md")
  ) {
    throw new Error("Only Markdown files can be read.");
  }

  const file = await safePath(relativePath);
  const info = await stat(file);

  if (!info.isFile() || info.size > MAX_FILE_BYTES) {
    throw new Error(
      "File is not a regular Markdown file or exceeds 1 MiB."
    );
  }

  return readFile(file, "utf8");
}

async function walk(dir, out = [], depth = 0) {
  if (depth > MAX_DEPTH) {
    throw new Error("FUTELVO folder nesting limit exceeded.");
  }

  for (const entry of await readdir(dir, {
    withFileTypes: true,
  })) {
    if (entry.name.startsWith(".")) {
      continue;
    }

    const full = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      await walk(full, out, depth + 1);
    } else if (
      entry.isFile() &&
      entry.name.endsWith(".md")
    ) {
      out.push(full);

      if (out.length > MAX_FILES) {
        throw new Error(
          "FUTELVO file listing limit exceeded."
        );
      }
    }
  }

  return out;
}

function createFutelvoServer() {
  const server = new McpServer({
    name: "futelvo",
    version: "0.2.0",
  });

  server.registerTool(
    "futelvo_get_brand",
    {
      description:
        "Return the current FUTELVO brand rules. Read-only.",
      inputSchema: {},
    },
    async () => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              channel: "FUTELVO",
              handle: "@FUTELVO",
              slogan: "Where Football Lives.",
              identity: [
                "Football",
                "Gaming",
                "Highlights",
                "Shorts",
              ],
              colors: [
                "Black",
                "White",
                "Electric Green",
                "Gold",
              ],
            },
            null,
            2
          ),
        },
      ],
    })
  );

  server.registerTool(
    "futelvo_get_rules",
    {
      description:
        "Read current title, description, tag, thumbnail and content rules. Read-only.",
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
        } catch (error) {
          if (error?.code === "ENOENT") {
            chunks.push(`## ${file}\n[not found]`);
          } else {
            throw error;
          }
        }
      }

      return {
        content: [
          {
            type: "text",
            text: chunks.join("\n\n"),
          },
        ],
      };
    }
  );

  server.registerTool(
    "futelvo_list_content",
    {
      description:
        "List Markdown content records in approved FUTELVO folders. Read-only.",
      inputSchema: {
        limit: z.number().int().min(1).max(200).default(50),
      },
    },
    async ({ limit }) => {
      const root = requireRoot();
      const results = [];

      for (const folder of [
        "videos",
        "seasons",
        "playlists",
      ]) {
        try {
          const files = await walk(
            await safePath(folder)
          );

          for (const file of files) {
            results.push(
              path
                .relative(root, file)
                .split(path.sep)
                .join("/")
            );

            if (results.length >= limit) {
              break;
            }
          }
        } catch (error) {
          if (error?.code !== "ENOENT") {
            throw error;
          }
        }

        if (results.length >= limit) {
          break;
        }
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(results, null, 2),
          },
        ],
      };
    }
  );

  server.registerTool(
    "futelvo_get_content",
    {
      description:
        "Read one approved FUTELVO Markdown record. Read-only.",
      inputSchema: {
        path: z.string().min(1),
      },
    },
    async ({ path: relativePath }) => ({
      content: [
        {
          type: "text",
          text: await readText(relativePath),
        },
      ],
    })
  );

  server.registerTool(
    "futelvo_search_content",
    {
      description:
        "Search approved FUTELVO Markdown records. Read-only.",
      inputSchema: {
        query: z.string().min(1),
        limit: z.number().int().min(1).max(100).default(20),
      },
    },
    async ({ query, limit }) => {
      const root = requireRoot();
      const matches = [];

      const searchableFiles = [
        "MASTER-CONTENT-INDEX.md",
      ];

      for (const folder of [
        "videos",
        "seasons",
        "playlists",
        "titles",
        "descriptions",
        "tags",
        "thumbnails",
      ]) {
        try {
          const files = await walk(
            await safePath(folder)
          );

          searchableFiles.push(
            ...files.map(file =>
              path
                .relative(root, file)
                .split(path.sep)
                .join("/")
            )
          );
        } catch (error) {
          if (error?.code !== "ENOENT") {
            throw error;
          }
        }

        if (searchableFiles.length > MAX_FILES) {
          throw new Error(
            "FUTELVO search file limit exceeded."
          );
        }
      }

      for (const relative of searchableFiles) {
        if (matches.length >= limit) {
          break;
        }

        let body;

        try {
          body = await readText(relative);
        } catch (error) {
          if (error?.code === "ENOENT") {
            continue;
          }

          throw error;
        }

        const index = body
          .toLowerCase()
          .indexOf(query.toLowerCase());

        if (index !== -1) {
          matches.push({
            path: relative,
            excerpt: body
              .slice(
                Math.max(0, index - 160),
                Math.min(
                  body.length,
                  index + query.length + 240
                )
              )
              .replace(/\s+/g, " "),
          });
        }
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(matches, null, 2),
          },
        ],
      };
    }
  );

  return server;
}

if (
  (process.env.FUTELVO_TRANSPORT ?? "stdio") === "http"
) {
  const token = process.env.FUTELVO_API_TOKEN;

  if (!token || token.length < 32) {
    throw new Error(
      "FUTELVO_API_TOKEN must be set and at least 32 characters."
    );
  }

  const expected = Buffer.from(`Bearer ${token}`);

  const allowedOrigins = new Set(
    (process.env.FUTELVO_ALLOWED_ORIGINS ?? "")
      .split(",")
      .map(value => value.trim())
      .filter(Boolean)
      .map(value => {
        let parsed;

        try {
          parsed = new URL(value);
        } catch {
          throw new Error(
            "Invalid FUTELVO_ALLOWED_ORIGINS entry."
          );
        }

        if (
          !["http:", "https:"].includes(parsed.protocol) ||
          parsed.username ||
          parsed.password ||
          parsed.pathname !== "/" ||
          parsed.search ||
          parsed.hash
        ) {
          throw new Error(
            "FUTELVO_ALLOWED_ORIGINS must contain bare HTTP(S) origins."
          );
        }

        return parsed.origin;
      })
  );

  const httpServer = createServer(async (req, res) => {
    let pathname;

    try {
      pathname = new URL(
        req.url ?? "/",
        "http://localhost"
      ).pathname;
    } catch {
      res.writeHead(400, {
        "content-type": "application/json",
      });
      res.end(JSON.stringify({ error: "Invalid request URL" }));
      return;
    }

    const origin = req.headers.origin;
    let normalizedOrigin;

    if (origin !== undefined) {
      try {
        const parsed = new URL(origin);

        if (
          ["http:", "https:"].includes(parsed.protocol) &&
          !parsed.username &&
          !parsed.password &&
          parsed.origin === origin
        ) {
          normalizedOrigin = parsed.origin;
        }
      } catch {
        // Invalid origins are rejected below.
      }

      if (
        !normalizedOrigin ||
        !allowedOrigins.has(normalizedOrigin)
      ) {
        res.writeHead(403, {
          "content-type": "application/json",
        });
        res.end(
          JSON.stringify({ error: "Forbidden origin" })
        );
        return;
      }

      res.setHeader(
        "access-control-allow-origin",
        normalizedOrigin
      );
      res.setHeader("vary", "Origin");
    }

    if (
      pathname === "/mcp" &&
      req.method === "OPTIONS"
    ) {
      const requestedHeaders = (
        req.headers["access-control-request-headers"] ?? ""
      )
        .split(",")
        .map(value => value.trim().toLowerCase())
        .filter(Boolean);

      const permittedHeaders = new Set([
        "authorization",
        "content-type",
        "accept",
        "mcp-protocol-version",
      ]);

      if (
        requestedHeaders.some(
          header => !permittedHeaders.has(header)
        )
      ) {
        res.writeHead(400, {
          "content-type": "application/json",
        });
        res.end(
          JSON.stringify({
            error: "Unsupported preflight header",
          })
        );
        return;
      }

      res.writeHead(204, {
        "access-control-allow-methods":
          "GET, POST, DELETE, OPTIONS",
        "access-control-allow-headers":
          "Authorization, Content-Type, Accept, MCP-Protocol-Version",
        "access-control-max-age": "600",
      });

      res.end();
      return;
    }

    if (
      pathname === "/health" &&
      req.method === "GET"
    ) {
      res.writeHead(200, {
        "content-type": "application/json",
        "cache-control": "no-store",
      });

      res.end(
        JSON.stringify({
          status: "ok",
          service: "futelvo-mcp",
        })
      );

      return;
    }

    if (pathname !== "/mcp") {
      res.writeHead(404, {
        "content-type": "application/json",
      });
      res.end(JSON.stringify({ error: "Not found" }));
      return;
    }

    const supplied = Buffer.from(
      req.headers.authorization ?? ""
    );

    if (
      supplied.length !== expected.length ||
      !timingSafeEqual(supplied, expected)
    ) {
      res.writeHead(401, {
        "content-type": "application/json",
        "www-authenticate": "Bearer",
      });

      res.end(
        JSON.stringify({ error: "Unauthorized" })
      );

      return;
    }

    const declaredLength = Number(
      req.headers["content-length"] ?? 0
    );

    if (
      !Number.isFinite(declaredLength) ||
      declaredLength < 0 ||
      declaredLength > MAX_HTTP_BODY_BYTES
    ) {
      res.writeHead(413, {
        "content-type": "application/json",
        connection: "close",
      });

      res.end(
        JSON.stringify({ error: "Request body too large" })
      );

      return;
    }

    // Chunked requests are rejected so the request-size limit
    // cannot be bypassed by omitting Content-Length.
    if (
      req.headers["transfer-encoding"] &&
      req.headers["content-length"] === undefined
    ) {
      res.writeHead(411, {
        "content-type": "application/json",
        connection: "close",
      });

      res.end(
        JSON.stringify({
          error: "Content-Length is required",
        })
      );

      return;
    }

    const mcp = createFutelvoServer();

    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });

        let cleanupStarted = false;

    const cleanup = async () => {
      if (cleanupStarted) return;
      cleanupStarted = true;

      await Promise.allSettled([
        transport.close(),
        mcp.close(),
      ]);
    };

    res.once("finish", () => {
      void cleanup();
    });

    res.once("close", () => {
      void cleanup();
    });

    try {
      await mcp.connect(transport);
      await transport.handleRequest(req, res);
    } catch (error) {
      console.error(
        "FUTELVO MCP HTTP request failed:",
        error
      );

      if (!res.headersSent) {
        res.writeHead(500, {
          "content-type": "application/json",
        });

        res.end(
          JSON.stringify({ error: "MCP request failed" })
        );
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  });

  const port = Number(process.env.PORT ?? 3000);

  if (
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error("PORT must be a valid TCP port.");
  }

  httpServer.maxHeadersCount = 100;
  httpServer.maxHeaderSize = 16 * 1024;
  httpServer.headersTimeout = 10_000;
  httpServer.requestTimeout = 30_000;
  httpServer.timeout = 35_000;
  httpServer.keepAliveTimeout = 5_000;

  httpServer.listen(port, "0.0.0.0");
} else {
  await createFutelvoServer().connect(
    new StdioServerTransport()
  );
}
