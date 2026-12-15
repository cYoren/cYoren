// Cloudflare Worker for gustavocesarmarcelino.tech
// Static files live in /public. This Worker picks the page language from the
// visitor's country (Brazil gets Portuguese, everywhere else gets English),
// honours the lang cookie and serves /pt/ and /en/ explicitly.

const CANONICAL_HOST = "gustavocesarmarcelino.tech";
const LANGS = { pt: "pt-BR", en: "en" };

function cookieLang(request) {
  const cookie = request.headers.get("cookie") || "";
  const match = /(?:^|;\s*)lang=(pt|en)(?:;|$)/.exec(cookie);
  return match ? match[1] : null;
}

function countryLang(request) {
  const country = String((request.cf && request.cf.country) || request.headers.get("cf-ipcountry") || "").toUpperCase();
  if (country) return country === "BR" ? "pt" : "en";
  // No geolocation available (for example local development): fall back to the browser language.
  const accept = (request.headers.get("accept-language") || "").toLowerCase();
  return accept.startsWith("pt") ? "pt" : "en";
}

async function servePage(lang, env, url, cacheControl) {
  const asset = await env.ASSETS.fetch(new Request(new URL(`/${lang}/index.html`, url.origin).toString(), { method: "GET" }));
  if (!asset.ok) return new Response("Not Found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });

  const headers = new Headers();
  headers.set("content-type", "text/html; charset=utf-8");
  headers.set("content-language", LANGS[lang]);
  headers.set("cache-control", cacheControl);
  headers.set("vary", "Cookie, CF-IPCountry, Accept-Language");
  headers.set("x-content-type-options", "nosniff");
  headers.set("referrer-policy", "strict-origin-when-cross-origin");
  headers.set("x-frame-options", "DENY");
  headers.set("permissions-policy", "camera=(), microphone=(), geolocation=(), payment=()");
  return new Response(asset.body, { status: 200, headers });
}

function languageCookie(lang, url) {
  const secure = url.protocol === "https:" ? "; Secure" : "";
  return `lang=${lang}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname, search, hostname } = url;

    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", { status: 405, headers: { allow: "GET, HEAD" } });
    }

    // One canonical host: send www to the apex.
    if (hostname === `www.${CANONICAL_HOST}`) {
      return Response.redirect(`https://${CANONICAL_HOST}${pathname}${search}`, 301);
    }

    // Remember an explicit language choice from the header toggle, then return to the page.
    if (pathname === "/lang/pt" || pathname === "/lang/en" || pathname === "/lang/pt/" || pathname === "/lang/en/") {
      const lang = pathname.startsWith("/lang/pt") ? "pt" : "en";
      const nextParam = url.searchParams.get("next") || "/";
      const next = nextParam === "/pt/" || nextParam === "/en/" ? nextParam : "/";
      return new Response(null, {
        status: 302,
        headers: {
          location: next,
          "set-cookie": languageCookie(lang, url),
          "cache-control": "no-store",
        },
      });
    }

    // Explicit, shareable language URLs.
    if (pathname === "/pt" || pathname === "/pt/") {
      if (pathname === "/pt") return Response.redirect(`https://${CANONICAL_HOST}/pt/${search}`, 301);
      return servePage("pt", env, url, "public, max-age=0, must-revalidate");
    }
    if (pathname === "/en" || pathname === "/en/") {
      if (pathname === "/en") return Response.redirect(`https://${CANONICAL_HOST}/en/${search}`, 301);
      return servePage("en", env, url, "public, max-age=0, must-revalidate");
    }
    if (pathname === "/pt/index.html") return Response.redirect(`https://${CANONICAL_HOST}/pt/${search}`, 301);
    if (pathname === "/en/index.html") return Response.redirect(`https://${CANONICAL_HOST}/en/${search}`, 301);

    if (pathname === "/index.html") {
      return Response.redirect(`https://${CANONICAL_HOST}/${search}`, 301);
    }

    // Front door: Brazil gets Portuguese, everywhere else gets English.
    if (pathname === "/") {
      const forced = url.searchParams.get("lang");
      if (forced === "pt" || forced === "en") {
        const next = url.searchParams.get("next") === "keep" ? pathname : "/";
        return new Response(null, {
          status: 302,
          headers: {
            location: next,
            "set-cookie": languageCookie(forced, url),
            "cache-control": "no-store",
          },
        });
      }
      const lang = cookieLang(request) || countryLang(request);
      return servePage(lang, env, url, "private, no-store");
    }

    // Old now-page links land on the homepage.
    if (pathname === "/now" || pathname === "/now/") {
      return Response.redirect(`https://${CANONICAL_HOST}/${search}`, 301);
    }

    return env.ASSETS.fetch(request);
  },
};
