# YITF Content Schema

`content-record.schema.json` is the canonical record for one source asset and four independently prepared platform posts.

- `source` stores the master asset and usage-rights status.
- `status` tracks the overall workflow.
- `approval` records human approval.
- `platforms` always contains YouTube, Instagram, TikTok and Facebook, each with its own copy, media, schedule, publication result and metrics.

Never mark a platform post as `published` without a confirmed provider response and public URL or provider post ID. Unknown rights must block publishing until clarified. Timestamps must include an explicit timezone offset or `Z`.
