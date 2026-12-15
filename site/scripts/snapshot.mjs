// Writes public/data/snapshot.json: the last known GitHub data, used as the first paint
// and as a fallback when the API is rate-limited or GitHub is down.
//   node scripts/snapshot.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { collectGithub, GITHUB_USER } from "../src/github.js";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "..", "public", "data");
const outFile = join(outDir, "snapshot.json");

try {
  const data = await collectGithub({ token: process.env.GITHUB_TOKEN });
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outFile, JSON.stringify(data, null, 2) + "\n");
  const own = data.repos.filter((repo) => !repo.fork);
  const stars = data.repos.reduce((sum, repo) => sum + repo.stars, 0);
  const activeDays = data.contributions ? data.contributions.days.filter((day) => day[1] > 0).length : 0;
  console.log(
    `snapshot ${GITHUB_USER}: ${data.user.public_repos} repos (${own.length} own), ${stars} stars, ` +
      `${data.contributions?.total ?? "?"} contributions over ${activeDays} days, ${data.events.length} events`
  );
} catch (error) {
  console.error("snapshot failed:", error.message);
  if (!process.env.ALLOW_STALE_SNAPSHOT) process.exit(1);
}
