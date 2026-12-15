(() => {
  "use strict";

  const root = document.documentElement;
  const $ = (selector, ctx = document) => ctx.querySelector(selector);
  const $$ = (selector, ctx = document) => [...ctx.querySelectorAll(selector)];
  const nf = new Intl.NumberFormat("en-US");
  const svgNS = "http://www.w3.org/2000/svg";

  /* ------------------------------------------------------------------ *
   * Theme
   * ------------------------------------------------------------------ */
  const THEME_KEY = "gm-theme";
  const themeToggle = $("#theme-toggle");

  function syncThemeButton() {
    if (!themeToggle) return;
    const dark = root.dataset.theme === "dark";
    themeToggle.setAttribute("aria-pressed", String(dark));
    themeToggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  }

  themeToggle?.addEventListener("click", () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (e) {}
    syncThemeButton();
  });
  syncThemeButton();

  /* ------------------------------------------------------------------ *
   * Header: scrolled state, mobile menu, scrollspy
   * ------------------------------------------------------------------ */
  const header = $(".site-header");
  const onScroll = () => header?.classList.toggle("is-scrolled", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const menuToggle = $("#menu-toggle");
  const nav = $("#site-nav");

  function setMenu(open) {
    if (!nav || !menuToggle) return;
    nav.classList.toggle("is-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }

  menuToggle?.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
  nav?.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav?.classList.contains("is-open")) {
      setMenu(false);
      menuToggle?.focus();
    }
  });
  document.addEventListener("pointerdown", (event) => {
    if (nav?.classList.contains("is-open") && !nav.contains(event.target) && !menuToggle?.contains(event.target)) {
      setMenu(false);
    }
  });
  window.matchMedia("(min-width: 761px)").addEventListener("change", (event) => {
    if (event.matches) setMenu(false);
  });

  const navLinks = $$(".site-nav a");
  const groupOf = {
    now: "now",
    building: "work",
    github: "work",
    work: "work",
    dayjob: "work",
    research: "research",
    contact: "contact",
  };

  function setCurrent(id) {
    const group = groupOf[id] || id;
    for (const link of navLinks) {
      if (link.dataset.nav === group) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
  }

  for (const link of navLinks) {
    link.addEventListener("click", () => {
      const id = (link.getAttribute("href") || "").replace(/^#/, "");
      if (id) setCurrent(id);
    });
  }

  const sections = $$("main section[id]");
  let spyTicking = false;

  function updateCurrent() {
    spyTicking = false;
    if (!sections.length) return;
    const probe = window.scrollY + window.innerHeight * 0.36;
    let active = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top + window.scrollY <= probe) active = section;
    }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      active = sections[sections.length - 1];
    }
    setCurrent(active.id);
  }

  function requestSpy() {
    if (spyTicking) return;
    spyTicking = true;
    requestAnimationFrame(updateCurrent);
  }

  window.addEventListener("scroll", requestSpy, { passive: true });
  window.addEventListener("resize", requestSpy);
  updateCurrent();

  /* ------------------------------------------------------------------ *
   * Live clock — São Paulo
   * ------------------------------------------------------------------ */
  const clockSp = $("#clock-sp");
  const timeFmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Sao_Paulo" });
  const longFmt = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
    timeZoneName: "short",
  });

  function tickClock() {
    if (!clockSp) return;
    const now = new Date();
    try {
      clockSp.textContent = timeFmt.format(now);
      clockSp.setAttribute("datetime", now.toISOString());
      clockSp.title = `São Paulo — ${longFmt.format(now)}`;
    } catch (e) {
      /* Leave the baked time in place. */
    }
  }
  tickClock();
  window.setInterval(tickClock, 1000);

  /* ------------------------------------------------------------------ *
   * Copy email
   * ------------------------------------------------------------------ */
  const EMAIL = "gustavo.cesar.marcelino4@gmail.com";
  const copyBtn = $("#copy-email");
  const copyStatus = $("#copy-status");
  let copyTimer;

  function legacyCopy(text) {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (e) {}
    area.remove();
    return ok;
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (e) {
        /* Permission or gesture denied — fall back to the selection method. */
      }
    }
    return legacyCopy(text);
  }

  copyBtn?.addEventListener("click", async () => {
    let ok = false;
    try {
      ok = await copyText(EMAIL);
    } catch (e) {
      ok = false;
    }
    copyBtn.classList.toggle("is-copied", ok);
    copyBtn.setAttribute("aria-label", ok ? "Email address copied" : "Copy email address");
    if (copyStatus) copyStatus.textContent = ok ? "Copied to clipboard." : "Copy failed — select the address instead.";
    window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => {
      copyBtn.classList.remove("is-copied");
      copyBtn.setAttribute("aria-label", "Copy email address");
      if (copyStatus) copyStatus.textContent = "";
    }, 2400);
  });

  /* ------------------------------------------------------------------ *
   * GitHub data
   * ------------------------------------------------------------------ */
  const LANG_COLORS = {
    Dart: "#00B4AB",
    TypeScript: "#3178C6",
    C: "#7D7D7D",
    Python: "#3572A5",
    PowerShell: "#3C7DD9",
    Shell: "#89E051",
    "Jupyter Notebook": "#DA5B0B",
  };

  const repoEls = $$("[data-repo]");
  const heatmap = $("#heatmap");
  const heatmapScroll = $("#heatmap-scroll");
  const activityList = $("#activity-list");
  const absFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const dayFmt = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

  function timeAgo(iso, long = false) {
    const then = new Date(iso).getTime();
    if (!Number.isFinite(then)) return "";
    const minutes = Math.max(0, Math.round((Date.now() - then) / 60000));
    if (minutes < 1) return "just now";
    if (!long) {
      if (minutes < 60) return `${minutes}m ago`;
      const hours = Math.round(minutes / 60);
      if (hours < 24) return `${hours}h ago`;
      const days = Math.round(hours / 24);
      if (days < 14) return `${days}d ago`;
      return absFmt.format(new Date(then)).replace(/ \d{4}$/, "");
    }
    if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
    const days = Math.round(hours / 24);
    if (days < 14) return `${days} day${days === 1 ? "" : "s"} ago`;
    const weeks = Math.round(days / 7);
    if (weeks < 8) return `${weeks} week${weeks === 1 ? "" : "s"} ago`;
    return absFmt.format(new Date(then));
  }

  function setNumber(el, value) {
    if (!el || !Number.isFinite(value)) return;
    el.textContent = nf.format(value);
  }

  function renderRepos(repos) {
    const byName = new Map(repos.map((repo) => [repo.name, repo]));
    for (const el of repoEls) {
      const repo = byName.get(el.dataset.repo);
      if (!repo) continue;
      for (const node of el.querySelectorAll("[data-stars]")) node.textContent = nf.format(repo.stars || 0);
      const starWrap = el.querySelector(".stars, .card-stars");
      if (starWrap) starWrap.title = `${nf.format(repo.stars || 0)} star${repo.stars === 1 ? "" : "s"} on GitHub`;
      for (const node of el.querySelectorAll("[data-language]")) {
        if (repo.language) node.textContent = repo.language;
      }
      for (const node of el.querySelectorAll("[data-lang-dot]")) {
        const color = LANG_COLORS[repo.language];
        if (color) node.style.setProperty("--lang", color);
      }
      for (const node of el.querySelectorAll("[data-pushed]")) {
        if (!repo.pushed_at) continue;
        node.textContent = `Updated ${timeAgo(repo.pushed_at, true)}`;
        node.title = `Last push ${absFmt.format(new Date(repo.pushed_at))}`;
      }
    }
  }

  function svgEl(name, attrs = {}) {
    const node = document.createElementNS(svgNS, name);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
    return node;
  }

  function renderHeatmap(contributions, activeDays) {
    if (!heatmap) return;
    const days = contributions.days;
    const signature = `${contributions.total}:${days.length}:${days[0]?.[0]}:${days[days.length - 1]?.[0]}`;
    if (heatmap.dataset.signature === signature) return;
    heatmap.dataset.signature = signature;

    const byDate = new Map(days.map((day) => [day[0], day]));
    const first = new Date(`${days[0][0]}T00:00:00Z`);
    const last = new Date(`${days[days.length - 1][0]}T00:00:00Z`);
    const start = new Date(first);
    start.setUTCDate(start.getUTCDate() - start.getUTCDay());
    const end = new Date(last);
    end.setUTCDate(end.getUTCDate() + (6 - end.getUTCDay()));

    const dayCount = Math.round((end - start) / 86400000) + 1;
    const weeks = Math.ceil(dayCount / 7);
    const cell = 9;
    const pitch = 12;
    const left = 28;
    const top = 18;
    const width = left + weeks * pitch;
    const height = top + 7 * pitch;

    const svg = svgEl("svg", {
      width,
      height,
      viewBox: `0 0 ${width} ${height}`,
      role: "img",
      "aria-label": `${nf.format(contributions.total)} contributions across ${nf.format(activeDays)} days in the last year`,
    });

    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    let lastLabeledMonth = -1;
    const weekdayLabels = [
      [1, "Mon"],
      [3, "Wed"],
      [5, "Fri"],
    ];
    for (const [weekday, label] of weekdayLabels) {
      const text = svgEl("text", { x: 0, y: top + weekday * pitch + 8, class: "hm-text" });
      text.textContent = label;
      svg.appendChild(text);
    }

    for (let week = 0; week < weeks; week++) {
      const weekStart = new Date(start.getTime() + week * 7 * 86400000);
      const month = weekStart.getUTCMonth();
      if (month !== lastLabeledMonth) {
        lastLabeledMonth = month;
        const text = svgEl("text", { x: left + week * pitch, y: 10, class: "hm-text" });
        text.textContent = months[month];
        svg.appendChild(text);
      }
      for (let weekday = 0; weekday < 7; weekday++) {
        const date = new Date(start.getTime() + (week * 7 + weekday) * 86400000);
        const key = date.toISOString().slice(0, 10);
        const day = byDate.get(key);
        if (!day) continue;
        const [dateKey, count, level] = day;
        const rect = svgEl("rect", {
          x: left + week * pitch,
          y: top + weekday * pitch,
          width: cell,
          height: cell,
          rx: 2,
          class: `hm-cell hm-lvl-${Math.max(0, Math.min(4, level))}`,
          "data-date": dateKey,
        });
        const title = svgEl("title");
        title.textContent = count > 0 ? `${nf.format(count)} contribution${count === 1 ? "" : "s"} on ${dayFmt.format(date)}` : `No contributions on ${dayFmt.format(date)}`;
        rect.appendChild(title);
        svg.appendChild(rect);
      }
    }

    heatmap.replaceChildren(svg);
    if (heatmapScroll) {
      requestAnimationFrame(() => {
        // Only scroll when the calendar truly overflows (phones); leave breathing room alone on desktop.
        if (heatmapScroll.scrollWidth > heatmapScroll.clientWidth + 16) {
          heatmapScroll.scrollLeft = heatmapScroll.scrollWidth;
        }
      });
    }
  }

  function eventFragment(event) {
    const act = (text) => {
      const span = document.createElement("span");
      span.className = "act";
      span.textContent = text;
      return span;
    };
    const link = document.createElement("a");
    link.href = event.url || `https://github.com/cYoren/${event.repo}`;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = event.repo;

    const fragment = document.createDocumentFragment();
    if (event.type === "pr") {
      const number = event.number ? ` #${event.number}` : "";
      const verbs = {
        opened: `Opened a pull request${number} in `,
        merged: `Merged pull request${number} in `,
        closed: `Closed pull request${number} in `,
        reopened: `Reopened pull request${number} in `,
      };
      fragment.append(act(verbs[event.action] || `Updated pull request${number} in `), link);
    } else if (event.type === "push") {
      fragment.append(act("Pushed to "), link, act(event.ref ? ` · ${event.ref}` : ""));
    } else if (event.type === "create") {
      fragment.append(act(`Created ${event.ref_type || "branch"}${event.ref ? ` ${event.ref}` : ""} in `), link);
    } else if (event.type === "release") {
      fragment.append(act(`Published release${event.tag ? ` ${event.tag}` : ""} in `), link);
    } else {
      return null;
    }
    return fragment;
  }

  function renderActivity(events) {
    if (!activityList) return;
    const items = [];
    for (const event of events) {
      if (items.length >= 7) break;
      const fragment = eventFragment(event);
      if (!fragment) continue;
      const li = document.createElement("li");
      li.className = "activity-item";
      const text = document.createElement("p");
      text.className = "activity-text";
      text.append(fragment);
      const time = document.createElement("span");
      time.className = "activity-time";
      time.textContent = timeAgo(event.at);
      time.title = absFmt.format(new Date(event.at));
      li.append(text, time);
      items.push(li);
    }
    if (!items.length) {
      const li = document.createElement("li");
      li.className = "activity-empty";
      li.textContent = "No public activity in the last few days.";
      items.push(li);
    }
    activityList.replaceChildren(...items);
  }

  function applyGithub(data) {
    if (!data || !data.user) return;
    const repos = Array.isArray(data.repos) ? data.repos : [];
    renderRepos(repos);

    const stars = repos.reduce((sum, repo) => sum + (repo.stars || 0), 0);
    const repoCount = data.user.public_repos ?? repos.length;
    setNumber($("#stat-repos"), repoCount);
    setNumber($("#stat-repos-hero"), repoCount);
    setNumber($("#stat-stars"), stars);

    const contributions = data.contributions && Array.isArray(data.contributions.days) ? data.contributions : null;
    if (contributions && contributions.days.length) {
      const activeDays = contributions.days.filter((day) => day[1] > 0).length;
      setNumber($("#stat-contrib"), contributions.total);
      setNumber($("#stat-contrib-hero"), contributions.total);
      setNumber($("#stat-days"), activeDays);
      const summary = $("#heatmap-summary");
      if (summary) summary.textContent = `${nf.format(contributions.total)} contributions across ${nf.format(activeDays)} days in the last year.`;
      renderHeatmap(contributions, activeDays);
    }

    renderActivity(Array.isArray(data.events) ? data.events : []);
  }

  async function loadGithub() {
    try {
      const res = await fetch("/data/snapshot.json", { cache: "no-cache" });
      if (res.ok) applyGithub(await res.json());
    } catch (e) {}

    try {
      const res = await fetch("/api/github", { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const live = await res.json();
      if (live && live.user) applyGithub(live);
    } catch (e) {
      /* Keep the snapshot on screen. */
    }
  }

  loadGithub();
})();
