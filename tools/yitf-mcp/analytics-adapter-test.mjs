import assert from "node:assert/strict";
import { normalizeMetricoolRows, metricoolMetricCatalog } from "./metricool-adapter.mjs";

const complete = normalizeMetricoolRows({
  platform: "youtube",
  metrics: ["YTEV02", "YTEV05"],
  rows: [[120, 3, 20261201], [95, 1, 20261202]],
  from: "2026-12-01",
  to: "2026-12-02"
});
assert.equal(complete.data_quality.status, "complete");
assert.deepEqual(complete.rows[0].metrics, { video_views: 120, subscribers_gained: 3 });
assert.equal(complete.rows[1].date, "2026-12-02");

const partial = normalizeMetricoolRows({
  platform: "tiktok",
  metrics: ["TKEV02", "TKEV03"],
  rows: [[null, 0, 20261201]],
  from: "2026-12-01",
  to: "2026-12-02"
});
assert.equal(partial.data_quality.status, "partial");
assert.equal(partial.rows[0].metrics.video_views, null);
assert.equal(partial.rows[0].metrics.likes, 0);
assert.deepEqual(partial.data_quality.missing_dates, ["2026-12-02"]);
assert.equal(partial.data_quality.null_field_count, 1);

const empty = normalizeMetricoolRows({
  platform: "instagram",
  metrics: ["IGEV01"],
  rows: [],
  from: "2026-12-01",
  to: "2026-12-01"
});
assert.equal(empty.data_quality.status, "empty");
assert.deepEqual(metricoolMetricCatalog("facebook").FBEV22, "reels_video_views");

assert.throws(() => normalizeMetricoolRows({
  platform: "youtube", metrics: ["YTEV02"], rows: [[10, 20261203]],
  from: "2026-12-01", to: "2026-12-02"
}), /outside requested period/);
assert.throws(() => normalizeMetricoolRows({
  platform: "youtube", metrics: ["YTEV02"], rows: [[10, 20261201], [11, 20261201]],
  from: "2026-12-01", to: "2026-12-02"
}), /Duplicate/);
assert.throws(() => normalizeMetricoolRows({
  platform: "instagram", metrics: ["TKEV02"], rows: [[10, 20261201]],
  from: "2026-12-01", to: "2026-12-01"
}), /not mapped/);

console.log("YITF METRICOOL ADAPTER TEST: PASS");
