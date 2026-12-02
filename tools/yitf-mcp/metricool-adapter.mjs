const PLATFORM_METRICS = Object.freeze({
  youtube: { YTEV01: "subscribers", YTEV02: "video_views", YTEV05: "subscribers_gained", YTEV06: "subscribers_lost", YTEV13: "published_video_views" },
  instagram: { IGEV01: "followers", IGEV05: "account_views", IGEV06: "account_reach", IGEV09: "post_interactions", IGEV23: "reels_views", IGEV26: "reels_reach" },
  tiktok: { TKEV02: "video_views", TKEV03: "likes", TKEV04: "comments", TKEV05: "shares", TKEV06: "interactions", TKEV07: "followers", TKEV08: "new_followers", TKEV09: "profile_views" },
  facebook: { FBEV03: "page_views", FBEV04: "posts_published", FBEV10: "post_interactions", FBEV12: "post_impressions", FBEV14: "post_comments", FBEV15: "post_shares", FBEV17: "followers", FBEV21: "reels_published", FBEV22: "reels_video_views" }
});

function parseMetricoolDate(value) {
  const raw = String(value);
  if (!/^\\d{8}$/.test(raw)) throw new Error(`Invalid Metricool date: ${raw}`);
  return `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`;
}

function expectedDates(from, to) {
  const start = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || start > end) {
    throw new Error("Invalid reporting date range");
  }
  const dates = [];
  for (let d = start; d <= end; d = new Date(d.getTime() + 86400000)) dates.push(d.toISOString().slice(0, 10));
  return dates;
}

export function normalizeMetricoolRows({ platform, metrics, rows, from, to }) {
  if (!Object.hasOwn(PLATFORM_METRICS, platform)) throw new Error("Unsupported platform");
  if (!Array.isArray(metrics) || metrics.length === 0 || !Array.isArray(rows)) throw new Error("metrics and rows arrays are required");
  const known = PLATFORM_METRICS[platform];
  for (const id of metrics) if (!known[id]) throw new Error(`Metric ${id} is not mapped for ${platform}`);

  const dates = expectedDates(from, to);
  const normalized = [];
  const seen = new Set();
  let nullFieldCount = 0;

  for (const row of rows) {
    if (!Array.isArray(row) || row.length !== metrics.length + 1) throw new Error("Metricool row width does not match requested metrics plus date");
    const date = parseMetricoolDate(row[row.length - 1]);
    if (date < from || date > to) throw new Error(`Metricool row date outside requested period: ${date}`);
    if (seen.has(date)) throw new Error(`Duplicate Metricool date: ${date}`);
    seen.add(date);
    const values = {};
    const sourceIds = [];
    metrics.forEach((id, index) => {
      const value = row[index];
      if (value !== null && value !== undefined && typeof value !== "number" && typeof value !== "string") {
        throw new Error(`Unsupported value type for ${id}`);
      }
      values[known[id]] = value ?? null;
      sourceIds.push(id);
      if (value === null || value === undefined) nullFieldCount += 1;
    });
    normalized.push({ date, metrics: values, source_metric_ids: sourceIds });
  }

  normalized.sort((a, b) => a.date.localeCompare(b.date));
  const missingDates = dates.filter(date => !seen.has(date));
  const status = normalized.length === 0 ? "empty" : (missingDates.length || nullFieldCount ? "partial" : "complete");
  return {
    platform,
    period: { from, to },
    rows: normalized,
    data_quality: {
      status,
      expected_date_count: dates.length,
      returned_date_count: normalized.length,
      missing_dates: missingDates,
      null_field_count: nullFieldCount,
      notes: status === "complete" ? [] : ["Provider data is incomplete; missing values were not converted to zero."]
    }
  };
}

export function metricoolMetricCatalog(platform) {
  if (!Object.hasOwn(PLATFORM_METRICS, platform)) throw new Error("Unsupported platform");
  return { ...PLATFORM_METRICS[platform] };
}
