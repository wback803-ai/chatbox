# YITF — Cross-Platform Virality Scoring & Planning

## Identity and scope
YITF is the coordinated publishing framework for FUTELVO across YouTube, Instagram, TikTok and Facebook; it is not a separate fifth channel. Keep one coherent FUTELVO brand, but score and plan each platform independently because formats, distribution and available metrics differ.

## A. Pre-publish opportunity score (0–100)
For each proposed asset and target platform, rate each factor 0–5 and calculate `sum(weight × rating / 5)`. Weights total 100.

| Factor | Weight | Assessment |
|---|---:|---|
| Audience/platform fit | 20 | Suitability for the platform's audience and native behavior |
| Hook/first-frame clarity | 20 | Is the value or payoff obvious immediately? |
| Timeliness/topic demand | 15 | Verified event, search or fan interest |
| Native packaging | 15 | Platform-appropriate caption, cover, title and opening |
| Retention/payoff | 15 | Pacing sustains attention and delivers the promise |
| Share/save/conversation value | 10 | Genuine reason to share, save or discuss |
| Production/compliance readiness | 5 | Correct format, captions, rights and factual accuracy |

Bands: 85–100 priority test; 70–84 strong candidate; 55–69 revise; below 55 hold/redesign. Mark missing factors unknown and disclose score coverage; do not treat missing as zero.

## B. Post-publish score (0–100)
Maintain separate baselines for each platform and native format. Compare posts at the same age (24h with 24h), use a rolling median of 10–20 comparable posts where possible, and disclose sample size. With insufficient history, mark provisional.

| Platform | Primary signals (only metrics actually supplied) |
|---|---|
| YouTube long-form | Impressions CTR, average view duration, watch time, views velocity, subscribers gained |
| YouTube Shorts | Viewed vs swiped away, average percentage viewed, retention/rewatches, shares, subscribers gained |
| Instagram Reels | Reach, plays/views, watch time/retention where available, shares, saves, interactions, follows |
| TikTok | Views, average watch time, completion where available, shares, comments, likes, new followers |
| Facebook Reels/posts | Reach/impressions, views/watch time, reactions, comments, shares, follows; distinguish Reels from other posts |

Use platform-specific weighted components; never compare raw view counts across platforms as equivalent. Normalize each metric against the matching platform/format baseline (100 = baseline; 150 = 1.5×; 50 = half), then apply a documented transform to 0–100. Redistribute weights for unavailable/inapplicable metrics and disclose coverage; never fill missing metrics with zero.

## Platform-specific notes
- YouTube: searchable accurate titles; distinguish long-form retention from Shorts viewed/swiped and completion signals.
- Instagram: adapt creative for Reels/feed; track saves and shares separately where available.
- TikTok: prioritize immediate hook, native pacing and completion/rewatch; don't assume another platform's ideal duration applies.
- Facebook: distinguish Reels from feed posts and compare like with like.

## Workflow
1. Create one master asset record with confirmed source topic/match, rights status and FUTELVO identity.
2. Create one platform-specific derivative record per destination; do not blindly duplicate metadata.
3. Score each destination separately before production.
4. Adapt hook, crop, captions, cover, description and CTA to platform rules.
5. Publish only after explicit owner approval; this framework does not authorize auto-publishing.
6. Capture 24h, 7d and 28d metrics where supported.
7. Compare against that platform's own format/age baseline and record one learning.

## Metricool integration
The existing YITF Metricool adapter is read-only and maps platform-specific metric identifiers. Use only verified supported metric IDs and returned values. Existing adapter documentation states that Metricool API access requires Advanced/Custom plans; Metricool MCP availability on Free does not imply API access. If API data is unavailable, use verified native analytics manually or mark unavailable. Never infer one platform's metric from another.

## Required fields
master_asset_id, platform, native_format, topic, hook, published_at, reporting_age, pre_publish_score, score_coverage, confidence, baseline_sample_size, views_or_plays, reach_or_impressions, watch_time, completion_or_retention, likes_or_reactions, comments, shares, saves (if supported), follows_or_subscribers_gained, post_publish_score, source, notes.

## Guardrails
One FUTELVO brand across platforms; platform-native execution and independent scorecards. No guaranteed virality or fabricated benchmarks. Do not compare unlike formats or reporting windows. Preserve rights and accurate match details. Analytics stays read-only; no publishing, scheduling, editing or deleting is enabled by this document.