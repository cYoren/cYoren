// Collects the public GitHub data shown on the site.
// Shared by the Worker (/api/github, cached at the edge) and scripts/snapshot.mjs (build-time fallback).

export const GITHUB_USER = "cYoren";
const UA = "gustavocesarmarcelino.tech (+https://gustavocesarmarcelino.tech)";

function mapEvent(event) {
  const [owner, repo] = String(event?.repo?.name || "").split("/");
  if (!repo || owner.toLowerCase() !== GITHUB_USER.toLowerCase()) return null;
  const base = { repo, at: event.created_at, url: `https://github.com/${owner}/${repo}` };
  switch (event.type) {
    case "PullRequestEvent":
      return { ...base, type: "pr", action: event.payload?.action || null, number: event.payload?.number ?? null };
    case "PushEvent":
      return {
        ...base,
        type: "push",
        ref: String(event.payload?.ref || "").replace(/^refs\/heads\//, ""),
        commits: (event.payload?.commits || []).length || event.payload?.size || 0,
      };
    case "CreateEvent":
      return { ...base, type: "create", ref_type: event.payload?.ref_type || "branch", ref: event.payload?.ref || null };
    case "ReleaseEvent":
      return { ...base, type: "release", action: event.payload?.action || "published", tag: event.payload?.release?.tag_name || null };
    default:
      return null;
  }
}

export function parseContributions(html) {
  const dayRe = /<td[^>]*?data-date="(\d{4}-\d{2}-\d{2})"[^>]*?data-level="(\d)"[^>]*>[\s\S]*?<tool-tip[^>]*>([^<]*)<\/tool-tip>/g;
  const byDate = new Map();
  let match;
  while ((match = dayRe.exec(html))) {
    const [, date, level, text] = match;
    const counted = /^(\d[\d,]*) contributions?/.exec(text.trim());
    const count = counted ? Number(counted[1].replace(/,/g, "")) : /^No contributions/i.test(text.trim()) ? 0 : null;
    if (count === null) continue;
    byDate.set(date, [date, count, Number(level)]);
  }
  if (!byDate.size) return null;
  const days = [...byDate.values()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  const total = days.reduce((sum, day) => sum + day[1], 0);
  return { total, days };
}

export async function collectGithub({ token, fetchImpl = fetch } = {}) {
  const apiHeaders = {
    "user-agent": UA,
    accept: "application/vnd.github+json",
    "x-github-api-version": "2022-11-28",
  };
  if (token) apiHeaders.authorization = `Bearer ${token}`;

  const getJson = async (url) => {
    const res = await fetchImpl(url, { headers: apiHeaders, cf: { cacheTtl: 120, cacheEverything: true } });
    if (!res.ok) throw new Error(`GitHub API ${res.status} for ${url}`);
    return res.json();
  };

  const [userResult, reposResult, eventsResult, contribResult] = await Promise.allSettled([
    getJson(`https://api.github.com/users/${GITHUB_USER}`),
    getJson(`https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=pushed`),
    getJson(`https://api.github.com/users/${GITHUB_USER}/events/public?per_page=50`),
    fetchImpl(`https://github.com/users/${GITHUB_USER}/contributions`, {
      headers: { "user-agent": UA, accept: "text/html" },
      cf: { cacheTtl: 300, cacheEverything: true },
    }).then(async (res) => {
      if (!res.ok) throw new Error(`GitHub contributions ${res.status}`);
      return parseContributions(await res.text());
    }),
  ]);

  if (userResult.status !== "fulfilled") throw new Error("GitHub user request failed");
  const rawUser = userResult.value;

  const rawRepos = reposResult.status === "fulfilled" && Array.isArray(reposResult.value) ? reposResult.value : [];
  const repos = rawRepos
    .filter((repo) => !repo.private)
    .map((repo) => ({
      name: repo.name,
      fork: Boolean(repo.fork),
      description: repo.description || "",
      url: repo.html_url,
      homepage: repo.homepage || "",
      language: repo.language || null,
      stars: repo.stargazers_count ?? 0,
      forks: repo.forks_count ?? 0,
      pushed_at: repo.pushed_at,
    }));

  const rawEvents = eventsResult.status === "fulfilled" && Array.isArray(eventsResult.value) ? eventsResult.value : [];
  const events = rawEvents.map(mapEvent).filter(Boolean).slice(0, 12);

  const contributions = contribResult.status === "fulfilled" ? contribResult.value : null;

  return {
    user: {
      login: rawUser.login,
      name: rawUser.name,
      url: rawUser.html_url,
      avatar_url: rawUser.avatar_url,
      public_repos: rawUser.public_repos ?? repos.length,
      followers: rawUser.followers ?? 0,
      created_at: rawUser.created_at,
    },
    repos,
    events,
    contributions,
    fetched_at: new Date().toISOString(),
  };
}
