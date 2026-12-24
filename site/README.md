Status: current for site operations. Owner: this file for how the site is built, routed, deployed and updated; the visible site copy itself is owned by `public/pt/index.html` and `public/en/index.html`, and GitHub profile copy by the root `README.md`. Last verified: 2026-12-24 classification only; live site state was not rechecked. Dated status claims described below (cities served, CRM placeholder, private practice soon and no private appointments open, residency starting soon, emergency medicine today and clinical neurology next, YouTube coming later, and the Instagram snapshot date) are verify-before-use: check the live pages and Gustavo's current status before quoting or updating them, and update every surface that repeats a changed fact in the same PR (see `../AGENTS.md`).

# gustavocesarmarcelino.tech

Source of the physician personal site for **Gustavo César Marcelino**. It lives in the `site/` folder of [cYoren/cYoren](https://github.com/cYoren/cYoren) and is served by a Cloudflare Worker with static assets at **https://gustavocesarmarcelino.tech/**.

## What is on the page

- **Hero**: name, role, cities (Limeira, Vinhedo e Iracemápolis), registration (CRM-SP placeholder), a portrait card and the "private practice in clinical neurology, soon" status. No private appointments are open right now.
- **Sobre / About**: generalist physician with German citizenship, emergency medicine routine, residency in clinical neurology in Niedersachsen, Germany (starting soon), and the evidence-based writing on Instagram.
- **Atuação / Practice**: emergency medicine today, clinical neurology next, health communication online.
- **Conteúdo / Content**: the four latest Instagram posts (carousels and reels) with thumbnails and links to the original posts. `app.js` refreshes the cards from `/api/instagram` on every visit, so new posts appear without a deploy. Post captions stay in Portuguese on both language pages. YouTube is linked as the place for long videos, coming later.
- **Formação e credenciais / Training and credentials**: medical degree, residency, emergency practice and the first-author case report with its DOI.
- **Também construo / I also build**: MedHub, OnCall.med, Datalyst and ASCII Paper, with the live WebGL ASCII Paper banner (still fallback under reduced motion, starts when it scrolls near view).
- **Contato / Contact**: email (gustavo.marcelino@proton.me) with a copy button, plus Instagram, YouTube, GitHub, LinkedIn and ORCID.
- **Footer**: copyright, registration and the informational disclaimer.

## Languages

- `/` serves **Portuguese** when Cloudflare reports the visitor's country as Brazil (`request.cf.country` or `CF-IPCountry`), **English** otherwise. When no country is available (for example local dev) it falls back to `Accept-Language`, then English.
- `/pt/` and `/en/` are explicit, shareable, indexable URLs with `hreflang` and canonical links.
- The header toggle points to `/lang/pt` or `/lang/en`: the Worker sets a one-year `lang` cookie and returns to `/`, so the manual choice wins over geolocation afterwards. `/` with `?lang=pt` or `?lang=en` sets the same cookie.
- HTML responses carry `Content-Language` and `Vary: Cookie, CF-IPCountry, Accept-Language`.

## CRM placeholder

`CRM-SP 000000` is a placeholder and appears in both pages (hero meta, profile card, training list, footer) and in the share images. When the real number arrives, replace every `CRM-SP 000000` in:

- `public/pt/index.html`
- `public/en/index.html`
- `scripts/og.html`

Then run `npm run og` to rebuild `public/assets/og-pt.png` and `public/assets/og-en.png`. The placeholder is marked with an HTML comment in the pages.

## Instagram live feed

Instagram has no public feed without a token, but the account has **Website embeds** enabled. The Worker uses the public embed page for `@drgustavocesarmarcelino`, which returns the latest media without login, then serves the four newest posts as JSON at `/api/instagram`:

- `src/instagram.js` fetches `https://www.instagram.com/drgustavocesarmarcelino/embed/` with browser-like headers, reads the `contextJSON` payload (`graphql_media`), and normalizes each post to `code`, `kind` (`carousel`, `reel`, `photo`), `taken_at`, `image`, `permalink` and `text` (first paragraph of the caption, at most 190 characters).
- `/api/instagram` caches the result at the edge for 240 seconds (`caches.default`). On an Instagram error or a layout change, it serves the static snapshot `public/data/instagram.json` instead, so the endpoint always answers with usable data.
- `public/app.js` fetches `/api/instagram` with `cache: "no-store"` after page load, preloads the four cover images, and swaps the cards in `.ig-grid` only when all four are valid and loaded. Without JavaScript, or if the fetch or images fail, the static cards in the HTML stay in place.
- The static cards in `public/pt/index.html` and `public/en/index.html` mirror the snapshot (`public/data/instagram.json`): the four latest posts as of 2026-12-15, with thumbnails in `public/assets/instagram/` (`pressao.jpg`, `lpa.jpg`, `lpa-nejm.jpg`, `bracadeira.jpg`, 720x900, cropped 4:5 with the focus at 22% from the top). Live covers use the same `object-position` in CSS.
- Live dates are formatted in `America/Sao_Paulo`: `15 dez 2026` on the Portuguese page and `Dec 15, 2026` on the English page. Kind labels are localized; captions remain in Portuguese on both pages.
- Refresh the snapshot by updating both HTML grids, replacing the thumbnails and rewriting `public/data/instagram.json` from `/api/instagram` (swap the remote `image` URLs for local `/assets/instagram/...` paths).
- The handle is `@drgustavocesarmarcelino` and the channel for long videos is `UCBPAU9o39oeA5PO3cvym8Ow`.

If the embed page ever stops returning `contextJSON`, the live endpoint falls back to the snapshot and the page still works. Fix or replace `src/instagram.js` at that point.

## Project layout

```
public/
  pt/index.html       Portuguese page (generated by hand, committed)
  en/index.html       English page (generated by hand, committed)
  styles.css          tokens, light and dark themes, all components
  app.js              theme, menu, scrollspy, Instagram refresh, copy-email (localized)
  js/
    asciipaper.js     ASCII Paper renderer (vendored from the engine repo)
    fluid-field.js    pointer-driven fluid wake (vendored)
    banner.js         wires the engine into the Projects frame, lazy start
  assets/
    logo.svg          smooth GC monogram master (true vector path, currentColor)
    brand/
      gc-pixel.svg/.png   pixel GC monogram, 52-column grid (ASCII Paper vibe)
      gc-dither.svg/.png  dithered GC monogram, gradient with scanline runs (MedHub)
    favicon.svg/.ico/.png, apple-touch-icon.png
    portrait.jpg      real portrait, 480x480
    instagram/        four snapshot thumbnails, 720x900
    ascii-still.png   still fallback for the banner
    og-pt.png, og-en.png
  data/instagram.json static snapshot used as the /api/instagram fallback
  fonts/              Instrument Sans, Instrument Sans italic, JetBrains Mono (woff2)
  404.html            bilingual not-found page
  _headers            security and cache headers for static assets
  robots.txt, sitemap.xml, llms.txt
src/
  index.js            Worker: language detection, /lang/*, /pt/ /en/, www and /now redirects, /api/instagram
  instagram.js        reads the public Instagram profile embed and normalizes the latest posts
scripts/
  og.mjs + og.html    renders both share images with headless Chromium
wrangler.jsonc        Worker, assets and custom domains
```

## Routes

| Route | Behaviour |
| --- | --- |
| `/` | Portuguese for visitors from Brazil, English otherwise; remembers the `lang` cookie. |
| `/pt/`, `/en/` | Explicit language versions. `/pt` and `/en` redirect to the slash versions. |
| `/lang/pt`, `/lang/en` | Sets the language cookie and returns to `/`. Accepts `?next=/pt/` or `?next=/en/`. |
| `/api/instagram` | Latest four Instagram posts as JSON, edge-cached for 240 seconds, snapshot fallback. |
| `/now` | `301` to `/`. |
| `www.gustavocesarmarcelino.tech/*` | `301` to the apex domain. |
| anything else | `404.html` with a `404` status. |

## Brand marks and icons

- `public/assets/logo.svg` is the master GC monogram used in the header and the 404 page (smooth, `currentColor`).
- `public/assets/brand/gc-pixel.svg` is the pixel version: the master rasterized to a 52-column grid and rebuilt as amber rounded cells (880 cells, `viewBox="0 0 1040 640"`), with a 1200px PNG on the dark background (`gc-pixel.png`). Made for tech surfaces and ASCII Paper-style layouts.
- `public/assets/brand/gc-dither.svg` is the dither version: the master on a 150-column grid with an ordered 4x4 Bayer threshold and a brightness gradient, filled with horizontal runs (2537 runs, `viewBox="0 0 1200 744"`), with a 1200px PNG on the dark background (`gc-dither.png`). Made for MedHub sections.
- The site itself keeps the smooth monogram. The share images use the smooth mark in amber.
- `favicon.svg` is the smooth GC monogram (`logo.svg`) on a transparent background. A `prefers-color-scheme` rule fills it near-black (`#0a0b09`) in light browser themes and warm white (`#f5f2ea`) in dark themes. `favicon.ico` (16, 32 and 48px) and `favicon-32.png` are transparent ink fallbacks for browsers without SVG favicon support. `apple-touch-icon.png` is 180px with the ink monogram on an amber tile because iOS puts transparent icons on black. The pixel and dither variations stay in `public/assets/brand/` and are not used for icons. Pages link the icons with `?v=4`.

## Develop locally

```bash
npm install
npm run dev        # wrangler dev on http://localhost:8787
```

In local dev there is no Cloudflare country for the request, so `/` follows `Accept-Language`. To exercise the routing and the Instagram endpoint:

```bash
curl -I http://localhost:8787/                              # detected page
curl -s http://localhost:8787/ -H 'CF-IPCountry: BR'       # should be Portuguese
curl -s http://localhost:8787/ -H 'CF-IPCountry: DE'       # should be English
curl -I http://localhost:8787/lang/pt                      # sets cookie, 302 to /
curl -s -b 'lang=pt' http://localhost:8787/                # Portuguese regardless of country
curl -I http://localhost:8787/pt/                          # explicit Portuguese URL
curl -I http://localhost:8787/en/                          # explicit English URL
curl -s http://localhost:8787/api/instagram                # live posts or snapshot fallback
```

Direct `/pt/` and `/en/` are also available in the local browser.

## Deploy

From `site/` in this repository:

```bash
npm run og         # optional, rebuild share images after copy, name or CRM changes
npm run deploy     # wrangler deploy
```

Wrangler uses the logged-in OAuth session (`wrangler login`) or `CLOUDFLARE_API_TOKEN`. The apex and `www` custom domains are declared under `routes` in `wrangler.jsonc`, so deployment attaches them and provisions certificates automatically.

## Updating the content

- Copy lives directly in `public/pt/index.html` and `public/en/index.html`. Keep both in step when changing facts, sections or links. The pages intentionally avoid em dashes (U+2014) and en dashes (U+2013) in visible copy.
- The "Now" status items are the `.hero-status` block in the hero. Update the text when private appointments open or when the residency starts.
- The portrait is `public/assets/portrait.jpg` (currently linked as `portrait.jpg?v=2` in both pages because the asset cache lasts a day). When replacing the photo at the same path, bump that `?v=` number in `public/pt/index.html` and `public/en/index.html`.
- Registration number: see "CRM placeholder" above.

## Credits

- **Monogram**: Gustavo César Marcelino's GC mark, traced from the brand image into `public/assets/logo.svg` (one path, 2 subpaths, 66 cubic curves and 6 lines, `fill="currentColor"`, `fill-rule="evenodd"`, `viewBox="0 0 1000 619.76"`). The pixel and dither variations in `public/assets/brand/` derive from the same master. Favicons use the smooth monogram on a transparent background, switching between ink and warm white with the browser theme. The Apple touch icon puts the ink monogram on an amber tile, and the share images carry the smooth mark in amber.
- **ASCII Paper**: the renderer, GLSL and fluid wake in `public/js/` and `public/assets/ascii-still.png` come from [cYoren/asciipaper-engine](https://github.com/cYoren/asciipaper-engine). The fluid field is ported from `asciify-engine` (MIT, © ayangabryl).
- **Fonts**: Instrument Sans and JetBrains Mono, SIL Open Font License 1.1, via Fontsource.
- **Portrait and Instagram posts**: Gustavo César Marcelino.
- **Research links**: DOI as listed in the profile README.

MIT © 2026 Gustavo César Marcelino.
