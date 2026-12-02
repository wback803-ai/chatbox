# YITF Architecture

## Goal

Build one controlled workspace for one shared source asset adapted independently for YouTube, Instagram, TikTok, and Facebook.

## Principle

Create once, adapt four times.

The source asset is not assumed to have identical metadata, dimensions, captions, hashtags, covers, or publishing requirements across platforms.

## Layers

### 1. Source
- master media
- source URL
- permission/usage note
- filename
- duration and aspect ratio

### 2. Packaging
- platform-specific hook
- caption/description
- hashtags
- cover/thumbnail
- platform-specific title where applicable

### 3. Publishing
- destination account
- publish/schedule time
- status
- public URL
- error/retry state

### 4. Analytics
- views
- watch/retention metrics
- likes
- comments
- shares
- saves
- followers/subscribers
- platform-specific metrics

## Safety boundary

Phase 1 is read-only.
Phase 2 may add authenticated account inspection.
Phase 3 may add explicit publishing/scheduling only after permissions and platform behavior are verified.

## No paid dependency

Connected services are optional adapters, not hard dependencies.