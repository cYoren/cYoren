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
