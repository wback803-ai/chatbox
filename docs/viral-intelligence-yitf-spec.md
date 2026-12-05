# FUTELVO Viral Intelligence — YITF Specification

Status: Approved scope; implementation pending.

## Goal
Add a read-only **Viral Intelligence** capability to FUTELVO Control Room, with a separate analysis view for each YITF channel:
- YouTube — @FUTELVO
- Instagram — @futelvo
- TikTok — @futelvo
- Facebook — FUTELVO YITF

## Required behavior
1. Show an individual channel scorecard and trend for each network. Do not combine raw views from different platforms into a misleading ranking.
2. Detect breakout posts relative to that channel's own baseline (for example, recent median/typical performance), not a universal view threshold.
3. Explain why a post is rising or underperforming using available metrics, and show the measurement window and data freshness/coverage.
4. Give practical channel-specific next actions: hook/first seconds, format, caption/title, audience response, posting cadence and repurposing suggestions. Recommendations only; never edit or publish automatically.
5. Add a cross-channel comparison for the same content only when matching posts/videos can be reliably identified. Compare normalized performance (relative lift and engagement rates), not raw views alone.
6. Clearly label unavailable metrics; never fabricate retention, watch time, reach, shares, saves or follower conversions. Viral scores are signals, not guarantees or predictions.

## Per-network metrics
- **YouTube:** views, watch time, subscribers gained/lost, likes, comments, video-level daily views and audience retention where authorized/available.
- **Instagram:** Reels/content views, reach, interactions (likes/comments/saves/shares), follower growth; distinguish Reels from feed posts and Stories.
- **TikTok:** video views, reach, likes, comments, shares, interactions, profile views and follower growth.
- **Facebook:** Reels/content views, reach, reactions, comments, shares, page follows; distinguish Reels from feed posts and Stories.

## Integration constraints
- Metricool brand ID: 8474907; timezone: Asia/Kabul. Metricool currently exposes network data for all four YITF channels and is the primary shared analytics source.
- Zernio currently exposes the YouTube account only; do not make Instagram, TikTok or Facebook dependent on Zernio until those accounts are connected.
- Preserve read-only behavior. No auto-publishing, auto-editing, paid APIs, or requests for the user to paste secrets.
- Work within the existing free-plan path where possible; report any feature that genuinely requires a paid API or additional authorization before implementation.

## Acceptance checks
- Separate YouTube, Instagram, TikTok and Facebook views exist.
- Each view shows available metrics, baseline-relative breakout status, top/bottom content and clear data freshness/limitations.
- The overall YITF view summarizes all four channels without comparing incomparable raw metrics.
- No claim of guaranteed virality; no automatic content changes or publishing.
