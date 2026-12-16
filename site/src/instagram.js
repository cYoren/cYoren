// Collects the latest Instagram posts through the public profile embed page.
// Requires "Website embeds" to be enabled on the Instagram account (it is).
// Instagram offers no tokenless feed API, so the embed page is the lightest
// official surface that includes the newest posts. If it changes, the site
// keeps the last snapshot.

export const INSTAGRAM_USER = "drgustavocesarmarcelino";
const CANONICAL_HOST = "gustavocesarmarcelino.tech";
const UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function extractContext(html) {
  const key = '"contextJSON":"';
  const start = html.indexOf(key);
  if (start < 0) return null;
  let out = "";
  let escaped = false;
  for (let i = start + key.length; i < html.length; i++) {
    const ch = html[i];
    if (escaped) {
      out += "\\" + ch;
      escaped = false;
      continue;
    }
    if (ch === "\\") {
      escaped = true;
      continue;
    }
    if (ch === '"') break;
    out += ch;
  }
  try {
    return JSON.parse(JSON.parse('"' + out + '"')).context || null;
  } catch {
    return null;
  }
}

function makeExcerpt(raw) {
  const first = String(raw || "").split(/\n\s*\n/)[0].replace(/\s+/g, " ").trim();
  if (first.length <= 190) return first;
  const cut = first.slice(0, 190);
  const lastSpace = cut.lastIndexOf(" ");
  const trimmed = cut.slice(0, lastSpace > 110 ? lastSpace : 190).replace(/[\s,;:.!?-]+$/, "");
  return trimmed + "…";
}

export function parseInstagramContext(context) {
  const media = context && Array.isArray(context.graphql_media) ? context.graphql_media : [];
  const items = [];
  for (const entry of media) {
    const node = entry && entry.shortcode_media;
    if (!node || !node.shortcode || !node.display_url) continue;
    const video = Boolean(node.is_video) || node.__typename === "GraphVideo";
    const carousel = node.__typename === "GraphSidecar" || node.product_type === "carousel_container";
    const caption = node.edge_media_to_caption?.edges?.[0]?.node?.text || "";
    items.push({
      code: node.shortcode,
      kind: video ? "reel" : carousel ? "carousel" : "photo",
      taken_at: node.taken_at_timestamp ? node.taken_at_timestamp * 1000 : null,
      image: node.display_url,
      permalink: `https://www.instagram.com/${video ? "reel" : "p"}/${node.shortcode}/`,
      text: makeExcerpt(caption),
    });
  }
  items.sort((a, b) => (b.taken_at || 0) - (a.taken_at || 0));
  return items.slice(0, 4);
}

export async function collectInstagram({ handle = INSTAGRAM_USER, fetchImpl = fetch } = {}) {
  const embedUrl =
    `https://www.instagram.com/${handle}/embed/?cr=1&v=14&wp=440` +
    `&rd=${encodeURIComponent("https://" + CANONICAL_HOST)}&rp=${encodeURIComponent("/")}`;
  const res = await fetchImpl(embedUrl, {
    headers: {
      "user-agent": UA,
      accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "accept-language": "pt-BR,pt;q=0.9,en;q=0.8",
      referer: `https://${CANONICAL_HOST}/`,
      "sec-fetch-dest": "iframe",
      "sec-fetch-mode": "navigate",
      "sec-fetch-site": "cross-site",
    },
    cf: { cacheTtl: 180, cacheEverything: true },
    signal: typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(9000) : undefined,
  });
  if (!res.ok) throw new Error(`Instagram embed responded ${res.status}`);
  const html = await res.text();
  const context = extractContext(html);
  if (!context) throw new Error("Instagram embed context not found");
  const items = parseInstagramContext(context);
  if (!items.length) throw new Error("Instagram returned no posts");
  return {
    profile: {
      username: context.username,
      followers: context.followers_count,
      posts: context.posts_count,
    },
    items,
    fetched_at: new Date().toISOString(),
  };
}
