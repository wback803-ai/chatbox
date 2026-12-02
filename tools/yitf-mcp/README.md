# YITF MCP

Read-only MCP server for the YITF multi-platform content project.

## Local setup

Set `YITF_ROOT` to the absolute path of the YITF project.

In Chatbox Work Mode → MCP → Local (stdio):
- Command: `node`
- Args: `tools/yitf-mcp/server.mjs`
- Environment: `YITF_ROOT=/absolute/path/to/yitf-project`

## Tools

- `yitf_get_brand`
- `yitf_get_platform_rules`
- `yitf_list_content`
- `yitf_get_content`
- `yitf_search_content`
- `yitf_get_posting_matrix`

## Allowed read areas

The server permits Markdown reads from:
- `content/`
- `captions/`
- `hashtags/`
- `analytics/`
- `rules/`
- `MASTER-CONTENT-INDEX.md`
- `README.md`

Only the paths listed in the server's approved-root allowlist are accessible. The separate platform rule files currently live under `rules/`.

## Tests

From `tools/yitf-mcp/`, run:

```sh
npm test
```

This runs:
1. The MCP stdio smoke test, including tool discovery, reads, search, posting matrix, and path-traversal rejection.
2. Metricool analytics normalizer tests, including null preservation, missing dates, duplicate dates, and invalid metric mappings.
3. Metricool read-only API client tests using mocked HTTP responses; no live Metricool API request is made.

## Security and integration boundary

- The initial MCP integration is read-only.
- No account credentials are stored in this repository.
- The MCP exposes no publishing, scheduling, deletion, or overwrite tools.
- The Metricool API client is a separate read-only GET client. Live API access requires a Metricool plan that includes API access and a token supplied securely at runtime; the Free-plan Metricool connector remains separate.
