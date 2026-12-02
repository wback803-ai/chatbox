# YITF Roadmap

## Phase 1 — foundation

- [x] Define YITF architecture
- [x] Add read-only MCP server
- [x] Add platform rule slots
- [x] Add posting matrix
- [x] Add real platform rule content
- [x] Add source-content schema
- [x] Add validation test harness (execution still pending)

## Phase 2 — connected accounts

- [x] Verify YouTube connection via connected providers
- [x] Verify Instagram connection via Metricool and Buffer
- [x] Verify TikTok connection via Metricool and Buffer
- [x] Verify Facebook Page connection via Metricool and Buffer
- [x] Record connected account references in operational notes without storing secrets
- [ ] Add provider adapters

## Phase 3 — publishing

- [ ] Draft one platform-specific package from one source asset
- [ ] Human approval
- [ ] Schedule/publish through an approved provider
- [ ] Read back publication status and URL
- [ ] Retry failed destinations independently

## Phase 4 — analytics

- [x] Define unified analytics snapshot contract
- [x] Document platform metric dictionary and provider field mapping
- [x] Define data-quality and missing-value rules
- [x] Specify four-platform reporting layout
- [x] Build and test Metricool response normalizer
- [ ] Build live provider API adapter
- [ ] Build unified post ledger with stable provider post IDs
- [ ] Validate complete date coverage per platform
- [ ] Generate reusable weekly report

## Rule

Never claim a post was published unless the connected provider returns confirmed success/status.