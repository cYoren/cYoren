// Cloudflare Worker for gustavocesarmarcelino.tech
// Static files live in /public; this script handles redirects and /api/github.
import { collectGithub } from "./github.js";

const CACHE_TTL_SECONDS = 300;
const CANONICAL_HOST = "gustavocesarmarcelino.tech";

const jsonResponse = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      ...headers,
    },
  });

async function fallbackSnapshot(origin, env) {
  try {
    const res = await env.ASSETS.fetch(new Request(new URL("/data/snapshot.json", origin).toString()));
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function handleGithub(request, env, ctx) {
  const url = new URL(request.url);
  const cache = caches.default;
  const cacheKey = new Request(new URL("/api/github", url.origin).toString(), { method: "GET" });

  // Cloudflare may clamp or rewrite Cache-Control, so freshness is enforced with our own timestamp.
  const hit = await cache.match(cacheKey);
  if (hit) {
    const storedAt = Number(hit.headers.get("x-cached-at") || 0);
    if (Date.now() - storedAt < CACHE_TTL_SECONDS * 1000) {
      const res = new Response(hit.body, hit);
      res.headers.set("x-cache", "HIT");
      res.headers.set("cache-control", "public, max-age=60");
      return res;
    }
  }

  try {
    const data = await collectGithub({ token: env.GITHUB_TOKEN, fetchImpl: fetch });
    const body = JSON.stringify(data);
    const cacheable = new Response(body, {
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": `public, max-age=${CACHE_TTL_SECONDS}`,
        "x-cached-at": String(Date.now()),
      },
    });
    ctx.waitUntil(cache.put(cacheKey, cacheable));
    return jsonResponse(data, 200, {
      "cache-control": "public, max-age=60",
      "x-cache": "MISS",
    });
  } catch (error) {
    const fallback = await fallbackSnapshot(url.origin, env);
    if (fallback) {
      return jsonResponse({ ...fallback, stale: true }, 200, {
        "cache-control": "no-store",
        "x-cache": "FALLBACK",
      });
    }
    return jsonResponse({ error: "github_unavailable" }, 502, { "cache-control": "no-store" });
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // One canonical host: redirect www to the apex.
    if (url.hostname === `www.${CANONICAL_HOST}`) {
      return Response.redirect(`https://${CANONICAL_HOST}${url.pathname}${url.search}`, 301);
    }

    // Convenience alias, since the now page is the front door.
    if (url.pathname === "/now" || url.pathname === "/now/") {
      return Response.redirect(`https://${CANONICAL_HOST}/#now`, 301);
    }

    if (url.pathname === "/api/github") {
      if (request.method !== "GET") {
        return jsonResponse({ error: "method_not_allowed" }, 405, { allow: "GET" });
      }
      return handleGithub(request, env, ctx);
    }

    return env.ASSETS.fetch(request);
  },
};
