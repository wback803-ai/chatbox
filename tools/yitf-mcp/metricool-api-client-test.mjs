import assert from "node:assert/strict";
import { createMetricoolReadOnlyClient } from "./metricool-api-client.mjs";

let captured;
const fakeFetch = async (url, options) => {
  captured = { url: new URL(url), options };
  return { ok: true, status: 200, text: async () => JSON.stringify([{ date: "2026-12-01", value: 42 }]) };
};
const client = createMetricoolReadOnlyClient({
  token: "test-secret-token",
  userId: "12345",
  blogId: "8474907",
  fetchImpl: fakeFetch
});
const result = await client.getTimeline({
  network: "youtube",
  metric: "views",
  from: "2026-12-01T00:00:00+04:30",
  to: "2026-12-02T00:00:00+04:30",
  timezone: "Asia/Kabul",
  subject: "account"
});
assert.equal(result[0].value, 42);
assert.equal(captured.options.method, "GET");
assert.equal(captured.options.headers["X-Mc-Auth"], "test-secret-token");
assert.equal(captured.url.searchParams.get("blogId"), "8474907");
assert.equal(captured.url.searchParams.get("userId"), "12345");
assert.equal(captured.url.searchParams.get("network"), "youtube");
assert.equal(captured.url.searchParams.get("metric"), "views");
assert.equal(captured.url.searchParams.get("subject"), "account");
assert.equal(captured.url.searchParams.get("timezone"), "Asia/Kabul");
assert.equal(captured.url.pathname, "/api/v2/analytics/timelines");

assert.throws(() => createMetricoolReadOnlyClient({ token: "", userId: "1", blogId: "2", fetchImpl: fakeFetch }), /token is required/);
await assert.rejects(() => client.getTimeline({
  network: "x", metric: "views",
  from: "2026-12-01T00:00:00Z", to: "2026-12-02T00:00:00Z"
}), /Unsupported analytics network/);
await assert.rejects(() => client.getTimeline({
  network: "youtube", metric: "views",
  from: "2026-12-03T00:00:00Z", to: "2026-12-02T00:00:00Z"
}), /not be after/);

const denied = createMetricoolReadOnlyClient({
  token: "secret-must-not-leak", userId: "1", blogId: "2",
  fetchImpl: async () => ({ ok: false, status: 403, text: async () => "private details" })
});
await assert.rejects(() => denied.getTimeline({
  network: "facebook", metric: "pageFollows",
  from: "2026-12-01T00:00:00Z", to: "2026-12-02T00:00:00Z"
}), error => {
  assert.match(error.message, /HTTP 403/);
  assert.doesNotMatch(error.message, /secret-must-not-leak|private details/);
  return true;
});

console.log("YITF METRICOOL READ-ONLY API CLIENT TEST: PASS");
