# FUTELVO MCP

A small, local, read-only MCP server for Chatbox Work Mode.

## What it does

It exposes five tools:

- `futelvo_get_brand`
- `futelvo_get_rules`
- `futelvo_list_content`
- `futelvo_get_content`
- `futelvo_search_content`

The server never writes to the FUTELVO repository and never handles API keys, OAuth tokens, passwords, or publishing credentials.

## Requirements

This server uses the MCP TypeScript SDK already present in the Chatbox project:

- `@modelcontextprotocol/sdk`
- Node.js 20+

## Local setup

Set `FUTELVO_ROOT` to the local checkout of `wback803-ai/futelvo-youtube`.

From the Chatbox repository root:

```bash
FUTELVO_ROOT="C:\\path\\to\\futelvo-youtube" node tools/futelvo-mcp/server.mjs
```

For Chatbox Settings → MCP → Local (stdio):

- Command: `node`
- Args: `tools/futelvo-mcp/server.mjs`
- Environment: `FUTELVO_ROOT=<absolute path to futelvo-youtube>`

On Windows, use an absolute path in the environment value. Keep the FUTELVO checkout local and do not place credentials in it.

## Security

- Read-only.
- Path traversal is rejected.
- Only approved FUTELVO Markdown folders are searchable.
- Brand information is returned from fixed current rules.
- Missing `FUTELVO_ROOT` fails closed.

## Compatibility

Chatbox supports custom MCP over local stdio on desktop. The server should pass Chatbox's MCP Test before it is enabled.
