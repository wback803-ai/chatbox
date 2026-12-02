# YITF Platform Connections and Reporting

Last verified: 2026-12-02
Timezone: Asia/Kabul

## Confirmed account connections

| Provider | Platform | Account | Status | Notes |
|---|---|---|---|---|
| Metricool | YouTube | FUTELVO channel ID `UC_VXA5u1aBV9M8t1ODSasIA` | Listed in brand | Brand label is `Futelve` |
| Metricool | Instagram | `@futelvo` | Listed in brand | Profile identifier returned by Metricool |
| Metricool | TikTok | `@futelvo` | Listed in brand | Profile identifier returned by Metricool |
| Metricool | Facebook | Page ID `1548644121655211` | Listed in brand | Page identifier returned by Metricool |
| Zernio | YouTube | `@futelvo` | Connected | Only YouTube was returned by the connected Zernio account |
| Buffer | Facebook | `Futelve` | Connected | Channel reports not disconnected |
| Buffer | Instagram | `@futelvo` | Connected | Channel reports not disconnected |
| Buffer | TikTok | `@futelvo` | Connected | Channel reports not disconnected |

Metricool brand ID: `8474907`. Its configured timezone is `Asia/Kabul`.

## Analytics endpoint validation

Metricool's available-metrics endpoint returned metric catalogs for all four networks:
- YouTube: subscribers, channel/video views, subscriber gains/losses, published-video views and engagement metrics.
- Instagram: followers, account reach/views, feed-post and Reels views, reach, likes, comments and interactions.
- TikTok: followers, views, profile views, reach, likes, comments, shares and interactions.
- Facebook: page followers/views, feed-post reach/impressions/interactions, and Reels views/reach/engagement.

A read-only data request for 2026-11-03 through 2026-12-02 (Asia/Kabul) returned sparse rows with many null fields. Some daily values appeared, but the response was not sufficiently complete to claim reliable full-period totals for every platform. Treat the endpoint as discovered and callable, not yet validated for complete reporting.

Zernio's connected-account list returned only the YouTube account. Its recent-post listing returned zero posts, so it cannot currently provide a unified four-platform post inventory from the connected Zernio profile.

## Reporting rules and limitations

1. Keep platform metrics separate; views, reach, impressions, and engagement are not interchangeable across networks.
2. Preserve null as unavailable; never convert null to zero.
3. Do not publish, schedule, edit, delete, or retry posts as part of reporting.
4. Revalidate metric IDs and data completeness before each reporting period.
5. Buffer currently exposes three connected channels (Facebook, Instagram, TikTok); YouTube is not among the three channels returned by its channel listing.
6. Metricool's brand connection listing confirms configured network identifiers, but does not by itself prove that every analytics metric is currently populated.

## Current implementation boundary

The YITF MCP server in `tools/yitf-mcp` remains a local, read-only content/rules interface. This document records verified external account connections and analytics capability discovery; it does not claim that the MCP server has live provider API credentials or an automated synchronization pipeline.
