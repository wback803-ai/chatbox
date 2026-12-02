# FUTELVO MCP

Read-only MCP server for FUTELVO. Supports local stdio (desktop) and authenticated stateless Streamable HTTP (mobile/remote clients).

## Features

- Five read-only tools for brand rules, content records, and search.
- Local stdio mode remains the default.
- Remote Streamable HTTP at `/mcp`.
- Bearer-token authentication (minimum 32 characters).
- Constant-time token comparison.
- Browser Origin allowlist; native clients that omit Origin are supported.
- Markdown-only reads, approved folder allowlist, symlink escape checks, file-size and traversal limits.
- No publishing, deletion, overwrite, or account-credential tools.

## Local Chatbox setup (desktop)

Set `FUTELVO_ROOT` to the absolute path of the local `futelvo-youtube` checkout.

- Command: `node`
- Args: `tools/futelvo-mcp/server.mjs`
- Environment: `FUTELVO_ROOT=/absolute/path/to/futelvo-youtube`

## Remote deployment

Use a Node.js 22.13+ host that supports persistent environment variables and HTTPS.

Build/start from `tools/futelvo-mcp`:
- Build command: `npm install --omit=dev`
- Start command: `npm start`

Set these environment variables in the hosting provider's private environment settings (never commit secrets):

| Variable | Required | Value |
|---|---|---|
| `FUTELVO_TRANSPORT` | yes | `http` |
| `FUTELVO_ROOT` | yes | Absolute path to the checked-out FUTELVO repository |
| `FUTELVO_API_TOKEN` | yes | Random secret of at least 32 characters |
| `FUTELVO_ALLOWED_ORIGINS` | no | Comma-separated exact browser origins; leave empty for native clients only |
| `PORT` | host-provided | Usually injected automatically |

The hosting service must check out or securely provision the private `wback803-ai/futelvo-youtube` repository at build/runtime so `FUTELVO_ROOT` points to its root. Do not make the content repository public. Do not put the token in source control, build logs, or client-side code.

Health check: `/health`
MCP endpoint: `/mcp`
Authorization header: `Bearer <FUTELVO_API_TOKEN>`

## Available tools

- `futelvo_get_brand`
- `futelvo_get_rules`
- `futelvo_list_content`
- `futelvo_get_content`
- `futelvo_search_content`

## Tests

Run `npm test` from this directory. Tests use an isolated temporary fixture and verify stdio/HTTP behavior, authentication, and traversal protection without touching real FUTELVO data.
