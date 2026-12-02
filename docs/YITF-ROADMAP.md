# YITF Roadmap

## Phase 1 — foundation

- [x] Define YITF architecture
- [x] Add read-only MCP server
- [x] Add platform rule slots
- [x] Add posting matrix
- [x] Add real platform rule content
- [x] Add source-content schema
- [x] Add validation test harness and execute it in the test suite

## Phase 2 — connected accounts

- [x] Verify YouTube connection via connected providers
- [x] Verify Instagram connection via Metricool and Buffer
- [x] Verify TikTok connection via Metricool and Buffer
- [x] Verify Facebook Page connection via Metricool and Buffer
- [x] Record connected account references in operational notes without storing secrets
- [ ] Add provider adapters for unified YITF workflows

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
- [x] Build and mock-test a read-only Metricool analytics API client
- [ ] Obtain an eligible provider API credential through an approved plan (currently unavailable on the Free plan; do not upgrade or incur cost without explicit approval)
- [ ] Validate live API requests and complete date coverage per platform
- [ ] Build unified post ledger with stable provider post IDs
- [ ] Generate reusable weekly report

## Current verified limits

- Metricool's Free-plan connector can be used for available analytics, but the tested period returned sparse/incomplete data. Do not treat those results as complete period totals.
- The separate Metricool API client has only been tested with mocked HTTP responses; it has not made a live API request.
- The YITF MCP server remains a local read-only content/rules MCP. It does not publish, schedule, edit, delete, or retry posts.

## Rule

Never claim a post was published unless the connected provider returns confirmed success/status.
