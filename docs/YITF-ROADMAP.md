# YITF Roadmap

## Phase 1 — foundation

- [x] Define YITF architecture
- [x] Add read-only MCP server
- [x] Add platform rule slots
- [x] Add posting matrix
- [ ] Add real platform rule content
- [ ] Add source-content schema
- [ ] Add validation tests

## Phase 2 — connected accounts

- [ ] Verify YouTube connection
- [ ] Verify Instagram connection
- [ ] Verify TikTok connection
- [ ] Verify Facebook Page connection
- [ ] Record account IDs without storing secrets
- [ ] Add provider adapters

## Phase 3 — publishing

- [ ] Draft one platform-specific package from one source asset
- [ ] Human approval
- [ ] Schedule/publish through an approved provider
- [ ] Read back publication status and URL
- [ ] Retry failed destinations independently

## Phase 4 — analytics

- [ ] Unified post ledger
- [ ] Platform-normalized metrics
- [ ] Per-platform performance comparison
- [ ] Reusable weekly report

## Rule

Never claim a post was published unless the connected provider returns confirmed success/status.