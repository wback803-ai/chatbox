const BASE_URL = "https://app.metricool.com/api";
const ALLOWED_NETWORKS = new Set(["youtube", "instagram", "tiktok", "facebook"]);

function requiredString(value, name) {
  if (typeof value !== "string" || value.trim() === "") throw new Error(`${name} is required`);
  return value.trim();
}

function validDateTime(value, name) {
  const v = requiredString(value, name);
  if (!Number.isFinite(Date.parse(v))) throw new Error(`${name} must be a valid ISO date-time`);
  return v;
}

export function createMetricoolReadOnlyClient({
  token,
  userId,
  blogId,
  fetchImpl = globalThis.fetch
}) {
  const apiToken = requiredString(token, "Metricool API token");
  const accountId = requiredString(String(userId ?? ""), "Metricool user ID");
  const brandId = requiredString(String(blogId ?? ""), "Metricool blog ID");
  if (typeof fetchImpl !== "function") throw new Error("A fetch implementation is required");

  async function getTimeline({ network, metric, from, to, timezone, subject, scope }) {
    if (!ALLOWED_NETWORKS.has(network)) throw new Error("Unsupported analytics network");
    const metricName = requiredString(metric, "metric");
    const start = validDateTime(from, "from");
    const end = validDateTime(to, "to");
    if (Date.parse(start) > Date.parse(end)) throw new Error("from must not be after to");

    const url = new URL(`${BASE_URL}/v2/analytics/timelines`);
    url.searchParams.set("network", network);
    url.searchParams.set("metric", metricName);
    url.searchParams.set("from", start);
    url.searchParams.set("to", end);
    url.searchParams.set("userId", accountId);
    url.searchParams.set("blogId", brandId);
    if (timezone) url.searchParams.set("timezone", requiredString(timezone, "timezone"));
    if (subject) url.searchParams.set("subject", requiredString(subject, "subject"));
    if (scope) url.searchParams.set("scope", requiredString(scope, "scope"));

    const response = await fetchImpl(url, {
      method: "GET",
      headers: {
        "X-Mc-Auth": apiToken,
        "Accept": "application/json"
      }
    });

    const bodyText = await response.text();
    if (!response.ok) {
      // Do not echo request headers or credentials in errors.
      throw new Error(`Metricool API request failed with HTTP ${response.status}`);
    }
    try {
      return JSON.parse(bodyText);
    } catch {
      throw new Error("Metricool API returned a non-JSON response");
    }
  }

  return Object.freeze({ getTimeline });
}
