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

## Remote deployment on Render

Render can deploy the Chatbox repo as a Node.js web service from the `futelvo/remote-mcp-android-2026-12-02` branch. The service uses `tools/futelvo-mcp` as its root directory.

The private `wback803-ai/futelvo-youtube` repository is provisioned at runtime. This keeps the content repository private and avoids putting a GitHub token into source code or a Docker/build image.

### Render settings

- Runtime: Node
- Branch: `futelvo/remote-mcp-android-2026-12-02`
- Root Directory: `tools/futelvo-mcp`
- Build Command: `npm install --omit=dev`
- Start Command: `npm start`
- Plan: Free
- Health Check Path: `/health`

Required environment variables:

| Variable | Required | Value |
|---|---|---|
| `FUTELVO_TRANSPORT` | yes | `http` |
| `FUTELVO_API_TOKEN` | yes | Random secret, at least 32 characters |
| `FUTELVO_CONTENT_REPO` | yes | `https://github.com/wback803-ai/futelvo-youtube.git` |
| `FUTELVO_GITHUB_TOKEN_FILE` | yes | `/etc/secrets/futelvo-github-token` |
| `FUTELVO_ALLOWED_ORIGINS` | no | Exact browser origins, comma-separated; leave empty for native clients |
| `FUTELVO_ROOT` | no | Leave empty; runtime provisioning uses the default Render path |
| `FUTELVO_REMOTE_CONTENT_ROOT` | no | Leave empty unless a custom runtime path is needed |
| `PORT` | host-provided | Render supplies this automatically |

Upload a Render Secret File named `futelvo-github-token` containing a fine-grained GitHub token with read-only Contents access to `wback803-ai/futelvo-youtube`. Do not put that token in the repo, `render.yaml`, logs, or Chatbox.

The GitHub token is passed to Git through process environment configuration rather than a credential-bearing clone URL. Git documents the `GIT_CONFIG_COUNT` / `GIT_CONFIG_KEY_<n>` / `GIT_CONFIG_VALUE_<n>` mechanism for runtime configuration. citeturn321333search0

## Render Blueprint

The repository root contains `render.yaml` for the service definition. Secret values are marked for Dashboard entry rather than committed to source.

## Security

- Read-only MCP tools.
- No publishing, deletion, overwrite, or account-credential tools.
- Private FUTELVO content repository remains private.
- GitHub token is used only to clone the content repository at runtime.
- MCP bearer token is separate from the GitHub token.
- Do not expose either token to the client.

## Endpoints

- Health: `/health`
- MCP: `/mcp`
- Authorization: `Bearer <FUTELVO_API_TOKEN>`

## Available tools

- `futelvo_get_brand`
- `futelvo_get_rules`
- `futelvo_list_content`
- `futelvo_get_content`
- `futelvo_search_content`

## Tests

Run `npm test` from this directory. Tests use an isolated temporary fixture and verify stdio/HTTP behavior, authentication, and traversal protection without touching real FUTELVO data.
