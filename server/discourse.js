import { cached } from "./cache.js";

const baseUrl = (process.env.DISCOURSE_BASE_URL || "https://discourse.threejs.org")
  .replace(/\/+$/, "");
const timeoutMs = Number(process.env.REQUEST_TIMEOUT_MS || 12000);
const ttl = Math.max(5, Number(process.env.CACHE_TTL_SECONDS || 45));

function safePath(path) {
  // Only allow known read-only Discourse JSON resources.
  if (!/^\/(?:site|categories|latest|top|tags|t\/\d+(?:\/\d+)?(?:\/posts)?|c\/[a-z0-9-]+\/\d+|search)(?:\.json)?(?:\?.*)?$/i.test(path)) {
    throw Object.assign(new Error("Unsupported Discourse resource"), { status: 400 });
  }
  return path;
}

export async function discourseGet(path) {
  // console.log(path);
  
  const endpoint = safePath(path);
  return cached(endpoint, ttl, async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const headers = { Accept: "application/json" };

    // Optional credentials are only for explicitly authorised, read-only access.
    if (process.env.DISCOURSE_API_KEY && process.env.DISCOURSE_API_USERNAME) {
      headers["Api-Key"] = process.env.DISCOURSE_API_KEY;
      headers["Api-Username"] = process.env.DISCOURSE_API_USERNAME;
    }

    try {
      const response = await fetch(`${baseUrl}${endpoint}`, {
        method: "GET",
        headers,
        signal: controller.signal,
        redirect: "follow"
      });

      if (!response.ok) {
        const error = new Error(`Source forum returned HTTP ${response.status}`);
        error.status = response.status === 429 ? 503 : 502;
        error.retryAfter = response.headers.get("retry-after");
        throw error;
      }

      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw Object.assign(new Error("Source forum did not return JSON"), { status: 502 });
      }
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  });
}
