// Renders scripts/og.html to public/assets/og-pt.png and og-en.png (1200x630)
// with headless Chromium. Run: node scripts/og.mjs
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const chrome = process.env.CHROME || "chromium";
const template = readFileSync(join(here, "og.html"), "utf8");
const logo = readFileSync(join(root, "public", "assets", "logo.svg"), "utf8");
const mark = logo.match(/<path[^>]*\/>/)[0].replace('fill="currentColor"', 'fill="#f0b93e"');

const variants = {
  pt: {
    eyebrow: "Médico generalista · CRM-SP 000000",
    tagline:
      "<strong>Medicina de emergência e neurologia clínica.</strong> Limeira, Vinhedo e Iracemápolis, SP. Residência em Niedersachsen, Alemanha, em breve.",
  },
  en: {
    eyebrow: "Generalist physician · CRM-SP 000000",
    tagline:
      "<strong>Emergency medicine and clinical neurology.</strong> Limeira, Vinhedo and Iracemápolis, Brazil. Residency in Niedersachsen, Germany, starting soon.",
  },
};

for (const [lang, values] of Object.entries(variants)) {
  const html = template
    .replaceAll("{{eyebrow}}", values.eyebrow)
    .replaceAll("{{tagline}}", values.tagline)
    .replaceAll("{{mark}}", mark);
  const tmp = join(here, `.og-${lang}.html`);
  const out = join(root, "public", "assets", `og-${lang}.png`);
  writeFileSync(tmp, html);
  try {
    execFileSync(
      chrome,
      [
        "--headless=new",
        "--no-sandbox",
        "--disable-gpu",
        "--hide-scrollbars",
        "--force-device-scale-factor=1",
        "--window-size=1200,630",
        "--virtual-time-budget=2500",
        `--screenshot=${out}`,
        pathToFileURL(tmp).href,
      ],
      { stdio: "ignore" }
    );
  } finally {
    unlinkSync(tmp);
  }
  console.log("wrote", out);
}
