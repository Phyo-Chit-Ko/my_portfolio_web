(() => {
  "use strict";

  const SUPPORTED = ["en", "my", "ja"];
  const root = document.documentElement;

  const safeGet = (key) => {
    try { return localStorage.getItem(key); } catch (_) { return null; }
  };
  const safeSet = (key, value) => {
    try { localStorage.setItem(key, value); } catch (_) {}
  };

  const translations = window.I18N || {};
  let lang = safeGet("lang");
  if (!SUPPORTED.includes(lang)) {
    const browserLang = (navigator.language || "en").slice(0, 2).toLowerCase();
    lang = SUPPORTED.includes(browserLang) ? browserLang : "en";
  }

  const t = (key) => {
    return (translations[lang] && translations[lang][key]) ||
      (translations.en && translations.en[key]) || key;
  };

  function applyLanguage(nextLang) {
    if (!SUPPORTED.includes(nextLang)) nextLang = "en";
    lang = nextLang;
    root.lang = lang;
    safeSet("lang", lang);

    document.querySelectorAll("[data-i18n]").forEach((element) => {
      const value = t(element.dataset.i18n);
      // Translation strings are authored in this project and intentionally
      // contain small HTML fragments for line breaks and accent spans.
      if (value.includes("<")) element.innerHTML = value;
      else element.textContent = value;
    });

    document.title = t("meta.title");
    const select = document.getElementById("lang-select");
    if (select) {
      select.value = lang;
      select.setAttribute("aria-label", t("ui.lang"));
    }

    const themeButton = document.getElementById("theme-toggle");
    if (themeButton) themeButton.setAttribute("aria-label", t("ui.theme"));

    const menuButton = document.getElementById("menu-toggle");
    const mobileMenu = document.getElementById("mobile-menu");
    if (menuButton && mobileMenu) {
      const isOpen = !mobileMenu.classList.contains("hidden");
      menuButton.setAttribute("aria-label", t(isOpen ? "ui.menuClose" : "ui.menuOpen"));
    }
  }

  function applyTheme(theme) {
    const selectedTheme = theme === "light" ? "light" : "dark";
    root.classList.toggle("light", selectedTheme === "light");
    safeSet("theme", selectedTheme);

    const button = document.getElementById("theme-toggle");
    if (button) {
      button.textContent = selectedTheme === "light" ? "☾" : "☀";
      button.setAttribute("aria-pressed", String(selectedTheme === "light"));
    }

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = selectedTheme === "light" ? "#f6f8fb" : "#080d19";
  }

  function init() {
    const config = window.PORTFOLIO_CONFIG || {};

    // Contact and profile links
    const email = config.email || "";
    const emailLink = document.getElementById("email-link");
    const emailText = document.getElementById("email-text");
    if (email && email.includes("@")) {
      if (emailLink) emailLink.href = `mailto:${email}`;
      if (emailText) emailText.textContent = email;
    } else {
      if (emailLink) {
        emailLink.href = "#contact";
        emailLink.addEventListener("click", (event) => {
          event.preventDefault();
          alert("Please add your email address in js/config.js before publishing.");
        });
      }
      if (emailText) emailText.textContent = "Add your email in js/config.js";
    }

    [["github-link", config.github], ["linkedin-link", config.linkedin]].forEach(([id, url]) => {
      const link = document.getElementById(id);
      if (!link) return;
      if (url && /^https?:\/\//i.test(url)) {
        link.href = url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.removeAttribute("data-placeholder-link");
        const label = link.querySelector("strong");
        if (label) {
          label.removeAttribute("data-i18n");
          label.textContent = url.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
        }
      }
    });

    const cvLink = document.querySelector("[data-cv-placeholder], a[download]");
    if (cvLink) {
      if (config.cvPath) {
        cvLink.href = config.cvPath;
        cvLink.setAttribute("download", "");
        cvLink.removeAttribute("data-cv-placeholder");
      } else {
        cvLink.href = "#contact";
        cvLink.removeAttribute("download");
        cvLink.addEventListener("click", (event) => {
          event.preventDefault();
          alert("Add your CV PDF to the assets folder and set cvPath in js/config.js.");
        });
      }
    }

    const year = document.getElementById("year");
    if (year) year.textContent = String(new Date().getFullYear());

    // Initialize preferences after the page elements exist.
    const savedTheme = safeGet("theme");
    const systemPrefersLight = window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: light)").matches;
    applyTheme(savedTheme === "light" || savedTheme === "dark"
      ? savedTheme
      : (systemPrefersLight ? "light" : "dark"));
    applyLanguage(lang);

    const themeButton = document.getElementById("theme-toggle");
    if (themeButton) {
      themeButton.addEventListener("click", () => {
        applyTheme(root.classList.contains("light") ? "dark" : "light");
      });
    }

    const languageSelect = document.getElementById("lang-select");
    if (languageSelect) {
      languageSelect.addEventListener("change", (event) => {
        applyLanguage(event.target.value);
      });
    }

    // Mobile navigation
    const menuButton = document.getElementById("menu-toggle");
    const mobileMenu = document.getElementById("mobile-menu");
    if (menuButton && mobileMenu) {
      menuButton.addEventListener("click", () => {
        const willOpen = mobileMenu.classList.contains("hidden");
        mobileMenu.classList.toggle("hidden", !willOpen);
        menuButton.setAttribute("aria-expanded", String(willOpen));
        menuButton.setAttribute("aria-label", t(willOpen ? "ui.menuClose" : "ui.menuOpen"));
      });

      mobileMenu.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => {
          mobileMenu.classList.add("hidden");
          menuButton.setAttribute("aria-expanded", "false");
          menuButton.setAttribute("aria-label", t("ui.menuOpen"));
        });
      });
    }

    // Progressive enhancement: content is visible by default. Only enable
    // scroll reveals when the browser supports IntersectionObserver.
    if (typeof window.IntersectionObserver === "function") {
      const revealItems = document.querySelectorAll(".reveal");
      const observer = new IntersectionObserver((entries, currentObserver) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            currentObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08 });

      root.classList.add("js-ready");
      revealItems.forEach((element) => observer.observe(element));
    } else {
      document.querySelectorAll(".reveal").forEach((element) => {
        element.classList.add("visible");
      });
    }

    document.querySelectorAll("[data-placeholder-link]").forEach((link) => {
      link.addEventListener("click", (event) => {
        event.preventDefault();
        alert(t("alert.placeholder"));
      });
    });
  }

  // This file is loaded at the end of index.html, but this also supports
  // moving it into the document head later.
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
