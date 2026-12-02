# YITF Content Schema

One master asset; four independently packaged platform posts.

## Source asset
- id
- source_file
- source_url
- rights_status (cleared / restricted / unknown)
- duration_seconds
- width
- height
- aspect_ratio
- language
- topic
- hook

## Per-platform package
For each of YouTube, Instagram, TikTok and Facebook:
- enabled
- title (where supported)
- caption_or_description
- hashtags
- cover_file
- target_account
- planned_publish_at

## Publication record
- approval_status
- publication_status
- provider_post_id
- public_url
- published_at
- error_message

## Analytics
- collected_at
- views
- watch_time_or_retention
- likes
- comments
- shares
- saves
- followers_or_subscribers_gained

## Validation
1. Unknown or restricted rights status blocks publishing.
2. Each platform package is reviewed separately.
3. Never report success without provider confirmation.
4. A failure on one platform does not change other platform statuses.
5. Never store access tokens or passwords in content records.