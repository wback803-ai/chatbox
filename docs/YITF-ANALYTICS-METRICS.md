# YITF Analytics Dictionary

Metrics are stored per platform, post and format. Do not add unlike metrics into one cross-platform total.

| Metric | Meaning | Reporting rule |
|---|---|---|
| views/plays | Platform-reported video views or plays | Preserve the provider's label and definition |
| reach | Unique accounts reached | Never treat as views |
| impressions | Times content was displayed | Null if not supplied |
| watch_time | Total watch time | Preserve source unit |
| avg_watch_time | Average watch duration | Compare within the same platform and format |
| completion_rate | Share reaching the end | Record only when supplied |
| likes/reactions | Positive reactions | Preserve platform label |
| comments | Comments/replies | Keep replies separate if available |
| shares | Shares/reposts | Definitions may differ |
| saves/favorites | Saved/bookmarked content | Null if unsupported |
| followers_gained | Follower/subscriber change | State net or gross when known |
| profile_actions | Attributed profile visits/actions | Preserve exact provider metric name |

## Snapshot fields

Each snapshot should include collection time, reporting period, provider, account, platform post ID, content format and the exact source metric labels.

## Rules

- Missing metrics are `null`, never zero.
- Compare like with like: Shorts with Shorts, Reels with Reels, and TikTok videos with TikTok videos.
- Keep provider-reported values; do not invent unavailable metrics or calculate unsupported totals.