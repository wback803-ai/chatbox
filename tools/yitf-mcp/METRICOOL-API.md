# Metricool read-only API adapter

This module only performs GET requests to Metricool's documented analytics timeline endpoint. It has no publishing, scheduling, update, or delete methods.

## Requirements

- Metricool API access is available on Advanced and Custom plans only. Metricool MCP remains available on Free plans.
- Create/copy the API access token from Metricool Account Settings → API.
- Find the Metricool user ID and brand/blog ID from the Metricool brand URL/account settings.
- Never commit the API token. Supply it through a secret manager or environment variable at runtime.

## Example

```js
import { createMetricoolReadOnlyClient } from "./metricool-api-client.mjs";

const client = createMetricoolReadOnlyClient({
  token: process.env.METRICOOL_API_TOKEN,
  userId: process.env.METRICOOL_USER_ID,
  blogId: process.env.METRICOOL_BLOG_ID
});

const data = await client.getTimeline({
  network: "youtube",
  metric: "views",
  from: "2026-12-01T00:00:00+04:30",
  to: "2026-12-02T23:59:59+04:30",
  timezone: "Asia/Kabul",
  subject: "account"
});
```

Metric names, subjects, and scopes are network-specific. Use the current Metricool Swagger specification and verify each combination before production collection. This client deliberately does not guess or normalize those combinations.

## Security

- Token is sent only in the `X-Mc-Auth` request header.
- User and brand IDs are sent as query parameters, as required by Metricool.
- Error messages never include request headers or response bodies.
- Only the documented analytics GET route is called.
- No automatic retry is performed.
- Tests use a mock fetch implementation and do not contact Metricool.

## Tests

Run `npm test` from this directory.
