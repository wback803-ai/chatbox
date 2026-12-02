# YITF Unified Reporting — Implementation Specification

Last verified: 2026-12-02  
Reporting timezone: Asia/Kabul  
Provider tested: Metricool brand `8474907`

## Objective

Produce a four-platform report for FUTELVO while preserving each platform's own metric definitions. This phase is analytics-only. It does not publish, schedule, edit, delete, or retry content.

## Data contract

Each normalized record follows `tools/yitf-mcp/schemas/analytics-snapshot.schema.json`. Required dimensions are provider, account, platform, period, timezone, collection time, metric values, and a data-quality status.

- Keep source metric IDs alongside normalized names.
- Preserve missing values as `null`; never turn null into zero.
- Keep account-level and post-level metrics distinct.
- Store the exact period and timezone used for each query.
- Do not combine views, reach, and impressions into one total.
- Compare Shorts/Reels/TikTok videos only with like-for-like formats and periods.

## Verified Metricool metric IDs

These IDs were returned by the provider's available-metrics catalog on 2026-12-02. Revalidate them before use because provider catalogs can change.

| Platform | Metric ID | Provider field | Meaning |
|---|---|---|---|
| YouTube | YTEV01 | subscribers | Subscriber count |
| YouTube | YTEV02 | videoViews | Channel video views |
| YouTube | YTEV05 | gained | Subscribers gained |
| YouTube | YTEV06 | lost | Subscribers lost |
| YouTube | YTEV13 | publishedVideoVideoViews | Views on published videos |
| Instagram | IGEV01 | followers | Follower count |
| Instagram | IGEV05 | views | Account views |
| Instagram | IGEV06 | reach | Account reach |
| Instagram | IGEV09 | interactions | Feed-post interactions |
| Instagram | IGEV23 | reelsViews | Reels views |
| Instagram | IGEV25 | reelsInteractions | Reels interactions |
| Instagram | IGEV26 | reelsReach | Reels reach |
| TikTok | TKEV02 | views | Video views |
| TikTok | TKEV03 | likes | Likes |
| TikTok | TKEV04 | comments | Comments |
| TikTok | TKEV05 | shares | Shares |
| TikTok | TKEV06 | interactions | Interactions |
| TikTok | TKEV07 | followers | Follower count |
| TikTok | TKEV08 | newFollowers | New followers |
| TikTok | TKEV09 | profileViews | Profile views |
| Facebook | FBEV03 | pageViews | Page views |
| Facebook | FBEV04 | posts | Feed posts published |
| Facebook | FBEV10 | interactions | Feed-post interactions |
| Facebook | FBEV12 | postsImpressions | Feed-post impressions |
| Facebook | FBEV14 | postsComments | Feed-post comments |
| Facebook | FBEV15 | postsShares | Feed-post shares |
| Facebook | FBEV17 | fbFollowers | Page follower count |
| Facebook | FBEV21 | reels | Reels published |
| Facebook | FBEV22 | reelsVideoViews | Reels video views |
| Facebook | FBEV23 | reelsLikes | Reels likes |
| Facebook | FBEV24 | reelsComments | Reels comments |
| Facebook | FBEV26 | reelsInteractions | Reels interactions |

## Provider response handling

The Metricool analytics tool returns rows as arrays. The request's ordered `metrics` list defines the metric-column order; the date is returned as the final row value in YYYYMMDD form. The adapter must:

1. Retain the exact ordered metric ID list used for the request.
2. Map each row position to that ordered list; treat the final element as the row date.
3. Preserve nulls without coercion.
4. Validate each non-null value as numeric where the selected metric is numeric.
5. Mark the result `partial` when requested fields are absent/null for expected dates, and `empty` when no usable rows exist.
6. Never assume omitted dates are zero-activity days.
7. Record raw response and request metadata in a secure operational store; do not commit tokens, secrets, or private raw exports to Git.

## First live test — limitations

The 2026-11-03 to 2026-12-02 test returned sparse daily rows. YouTube showed some daily view values and follower changes; Instagram mostly returned nulls for selected metrics; TikTok returned only a few dates; Facebook returned sparse data. These results prove the endpoint is callable, not that a full-period report is complete. The first production report must carry a visible partial-data warning until coverage checks pass.

## Report layout

1. Collection metadata: collected at, timezone, provider, date range, account.
2. Platform cards: platform-native views/reach/impressions, followers/subscribers, interactions.
3. Post leaderboard: only when post-level data and stable post IDs are available.
4. Period comparison: same platform, same metric definition, same duration.
5. Data-quality panel: expected dates, returned dates, missing metrics, provider errors.
6. Actions: recommendations only; no automatic publishing or scheduling.

## Current integration boundary

The YITF MCP server remains a local read-only content/rules MCP. Provider connectors are callable separately through the connected Metricool integration; no live credentials or automated synchronization have been added to the local MCP server. A secure provider adapter and scheduled collection job remain future implementation work.
