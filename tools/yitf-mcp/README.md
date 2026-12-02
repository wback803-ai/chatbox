# YITF MCP

Read-only MCP server for the YITF multi-platform content project.

## Local setup
Set YITF_ROOT to the absolute path of the YITF project.

In Chatbox Work Mode -> MCP -> Local (stdio):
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

## Allowed read areas
content/, platforms/, captions/, hashtags/, analytics/, rules/, MASTER-CONTENT-INDEX.md and README.md.

## Test
From the Chatbox repository root run:
node tools/yitf-mcp/smoke-test.mjs

The smoke test launches the real stdio server and checks tool discovery, reads, search, posting matrix and traversal rejection.

## Security
The initial integration is read-only. No account credentials are stored and no publishing, deletion or overwrite tools are exposed.