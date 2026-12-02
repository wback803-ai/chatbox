# YITF Central Content Workflow

## One source, four platform packages

1. Register the master asset once in a content record.
2. Confirm ownership, licensing or permission. `unknown` or `restricted` rights block publishing.
3. Record source facts only; never invent names, scores, dates, locations or claims.
4. Create four separate packages for YouTube, Instagram, TikTok and Facebook.
5. Validate media type, aspect ratio, duration, caption, hashtags, cover, destination account and provider constraints independently.
6. Review all packages and obtain explicit human approval.
7. Schedule or publish each destination independently. A failure on one platform must not cause duplicate posting on another.
8. Read back provider status and public URL; only then mark that destination published.
9. Collect analytics separately by platform and content format.
10. Use performance findings to improve the next package.

## Workflow states

`idea → draft → in_review → approved → scheduled → published`

Failures move only the affected destination to `failed`. Before retrying, check whether the original post already exists.

## Safety

- Never store credentials, access tokens or private keys in this repository.
- The initial MCP remains read-only.
- Never publish without explicit approval of final media, copy, destination accounts and timing.
- A scheduled post is not a published post.
- Store timestamps with timezone; project timezone is `Asia/Kabul`.

## Canonical record

Use `tools/yitf-mcp/schemas/content-record.schema.json` for the single source record and platform-specific states.