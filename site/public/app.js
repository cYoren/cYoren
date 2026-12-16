(() => {
  "use strict";

  const root = document.documentElement;
  const isPt = (root.lang || "").toLowerCase().startsWith("pt");
  const $ = (selector, ctx = document) => ctx.querySelector(selector);
  const $$ = (selector, ctx = document) => [...ctx.querySelectorAll(selector)];

  const STRINGS = {
    pt: {
      themeDark: "Mudar para o tema escuro",
      themeLight: "Mudar para o tema claro",
      menuOpen: "Abrir menu",
      menuClose: "Fechar menu",
      copyLabel: "Copiar endereço de e-mail",
      copyDone: "Endereço copiado",
      copyDoneStatus: "Copiado para a área de transferência.",
      copyFailStatus: "Não foi possível copiar. Selecione o endereço.",
    },
    en: {
      themeDark: "Switch to dark theme",
      themeLight: "Switch to light theme",
      menuOpen: "Open menu",
      menuClose: "Close menu",
      copyLabel: "Copy email address",
      copyDone: "Email address copied",
      copyDoneStatus: "Copied to clipboard.",
      copyFailStatus: "Copy failed. Select the address instead.",
    },
  };
  const t = isPt ? STRINGS.pt : STRINGS.en;

  /* ------------------------------------------------------------------ *
   * Theme
   * ------------------------------------------------------------------ */
  const THEME_KEY = "gm-theme";
  const themeToggle = $("#theme-toggle");

  function syncThemeButton() {
    if (!themeToggle) return;
    const dark = root.dataset.theme === "dark";
    themeToggle.setAttribute("aria-pressed", String(dark));
    themeToggle.setAttribute("aria-label", dark ? t.themeLight : t.themeDark);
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
    menuToggle.setAttribute("aria-label", open ? t.menuClose : t.menuOpen);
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
  window.matchMedia("(min-width: 921px)").addEventListener("change", (event) => {
    if (event.matches) setMenu(false);
  });

  const navLinks = $$(".site-nav a");
  const groupOf = {
    inicio: null,
    sobre: "sobre",
    atuacao: "atuacao",
    conteudo: "conteudo",
    formacao: "formacao",
    projetos: "projetos",
    contato: "contato",
  };

  function setCurrent(id) {
    const group = Object.prototype.hasOwnProperty.call(groupOf, id) ? groupOf[id] : id;
    for (const link of navLinks) {
      if (group && link.dataset.nav === group) link.setAttribute("aria-current", "true");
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
   * Instagram: refresh the snapshot cards from the live Worker feed
   * ------------------------------------------------------------------ */
  const IG = {
    pt: {
      carousel: "Carrossel",
      reel: "Reel",
      photo: "Foto",
      altCarousel: "Capa do carrossel",
      altReel: "Capa do reel",
      altPhoto: "Foto",
      months: ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"],
    },
    en: {
      carousel: "Carousel",
      reel: "Reel",
      photo: "Photo",
      altCarousel: "Carousel cover",
      altReel: "Reel cover",
      altPhoto: "Photo",
      months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    },
  };
  const igText = isPt ? IG.pt : IG.en;
  const igGrid = $(".ig-grid");

  function igKind(kind) {
    if (kind === "carousel") return { label: igText.carousel, alt: igText.altCarousel };
    if (kind === "reel") return { label: igText.reel, alt: igText.altReel };
    return { label: igText.photo, alt: igText.altPhoto };
  }

  function igDate(ms) {
    const iso = new Date(ms).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    const [year, month, day] = iso.split("-");
    if (!year || !month || !day) return "";
    const monthName = igText.months[Number(month) - 1];
    if (!monthName) return "";
    return isPt ? `${Number(day)} ${monthName} ${year}` : `${monthName} ${Number(day)}, ${year}`;
  }

  function igCard(item) {
    const kind = igKind(item.kind);
    const link = document.createElement("a");
    link.className = "ig-card";
    link.href = item.permalink;
    link.target = "_blank";
    link.rel = "noopener";

    const media = document.createElement("figure");
    media.className = "ig-media";
    const img = document.createElement("img");
    img.src = item.image;
    img.alt = `${kind.alt}: ${item.text}`;
    img.width = 720;
    img.height = 900;
    img.loading = "lazy";
    img.decoding = "async";
    img.referrerPolicy = "no-referrer";
    media.appendChild(img);

    const body = document.createElement("div");
    body.className = "ig-body";
    const meta = document.createElement("p");
    meta.className = "ig-meta";
    meta.textContent = `${kind.label} · ${igDate(item.taken_at)}`;
    const text = document.createElement("p");
    text.className = "ig-text";
    text.textContent = item.text;
    body.append(meta, text);

    link.append(media, body);
    return { link, img };
  }

  function igPreload(url) {
    return new Promise((resolve) => {
      const probe = new Image();
      let settled = false;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        resolve(ok);
      };
      const timer = window.setTimeout(() => finish(false), 7000);
      probe.referrerPolicy = "no-referrer";
      probe.addEventListener("load", () => finish(true), { once: true });
      probe.addEventListener("error", () => finish(false), { once: true });
      probe.src = url;
    });
  }

  async function refreshInstagram() {
    if (!igGrid) return;
    let items = [];
    try {
      const response = await fetch("/api/instagram", {
        headers: { accept: "application/json" },
        cache: "no-store",
      });
      if (!response.ok) return;
      const data = await response.json();
      const raw = Array.isArray(data.items) ? data.items : [];
      items = raw
        .filter(
          (item) =>
            item &&
            typeof item.code === "string" &&
            /^[A-Za-z0-9_-]{5,24}$/.test(item.code) &&
            typeof item.permalink === "string" &&
            item.permalink.startsWith("https://www.instagram.com/") &&
            typeof item.image === "string" &&
            item.image.startsWith("https://") &&
            typeof item.text === "string" &&
            item.text.trim() &&
            Number.isFinite(item.taken_at)
        )
        .slice(0, 4);
    } catch (e) {
      return;
    }
    if (items.length < 4) return;
    const cards = items.map(igCard);
    const ready = await Promise.all(cards.map((card) => igPreload(card.img.src)));
    if (!ready.every(Boolean)) return;
    igGrid.replaceChildren(...cards.map((card) => card.link));
  }
  refreshInstagram();

  /* ------------------------------------------------------------------ *
   * Copy email
   * ------------------------------------------------------------------ */
  const EMAIL = "gustavo.marcelino@proton.me";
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
        /* Permission or gesture denied, fall back to the selection method. */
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
    copyBtn.setAttribute("aria-label", ok ? t.copyDone : t.copyLabel);
    if (copyStatus) copyStatus.textContent = ok ? t.copyDoneStatus : t.copyFailStatus;
    window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => {
      copyBtn.classList.remove("is-copied");
      copyBtn.setAttribute("aria-label", t.copyLabel);
      if (copyStatus) copyStatus.textContent = "";
    }, 2400);
  });
})();
