# YITF MCP

Read-only MCP server for the YITF project.

## Scope

YITF = YouTube • Instagram • TikTok • Facebook.

The server starts read-only. It does not publish, delete, overwrite, or store platform credentials.

## Local setup

Set YITF_ROOT to the absolute path of the YITF project.

Configure Chatbox Work Mode → MCP → Local (stdio):
- Command: node
- Args: tools/yitf-mcp/server.mjs
- Environment: YITF_ROOT=/absolute/path/to/yitf-project

## Tools

- yitf_get_brand
- yitf_get_platform_rules
- yitf_list_content
- yitf_get_content
- yitf_search_content
- yitf_get_posting_matrix

## Security

Only these YITF areas are readable: content/, platforms/, captions/, hashtags/, analytics/, rules/, MASTER-CONTENT-INDEX.md, README.md.
Traversal and absolute-path access are rejected.

## Compatibility

The Chatbox fork currently uses the MCP TypeScript SDK v1 line, so this server follows the same v1 stdio pattern. MCP v2 now uses serveStdio, but migration is not required for this integration.