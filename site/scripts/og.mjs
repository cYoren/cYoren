// Renders scripts/og.html to public/assets/og.png (1200x630) with headless Chromium.
//   node scripts/og.mjs
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const chrome = process.env.CHROME || "chromium";
const htmlUrl = pathToFileURL(join(here, "og.html")).href;
const out = join(root, "public", "assets", "og.png");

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
    htmlUrl,
  ],
  { stdio: "inherit" }
);
console.log("wrote", out);
