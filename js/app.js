(() => {
  "use strict";

  const config = window.EV_CONFIG || {};
  const resources = Array.isArray(window.EV_RESOURCES) ? window.EV_RESOURCES : [];
  const byId = (id) => document.getElementById(id);

  // Keep the full two-row header pinned to the top and reserve exactly its
  // measured height so page content never slides underneath it.
  const siteHeader = document.querySelector(".site-header");
  const syncFixedHeaderSpace = () => {
    if (!siteHeader || !document.body) return;
    const headerHeight = Math.ceil(siteHeader.getBoundingClientRect().height);
    if (headerHeight > 0) {
      document.documentElement.style.setProperty("--ev-header-height", `${headerHeight}px`);
      document.body.style.paddingTop = `${headerHeight}px`;
    }
  };
  syncFixedHeaderSpace();
  if (siteHeader && typeof ResizeObserver !== "undefined") {
    const headerObserver = new ResizeObserver(syncFixedHeaderSpace);
    headerObserver.observe(siteHeader);
  }
  window.addEventListener("load", syncFixedHeaderSpace, { once: true });
  window.addEventListener("resize", syncFixedHeaderSpace, { passive: true });

  // Theme switcher
  const themeToggle = byId("themeToggle");
  let savedTheme = "light";
  try { savedTheme = localStorage.getItem("ev-theme") || "light"; } catch (_) { /* Private / restricted storage: keep the default theme. */ }
  if (savedTheme === "dark") document.body.classList.add("dark-theme");
  const updateThemeLabel = () => {
    const isDark = document.body.classList.contains("dark-theme");
    themeToggle?.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
  };
  updateThemeLabel();
  themeToggle?.addEventListener("click", () => {
    document.body.classList.toggle("dark-theme");
    try { localStorage.setItem("ev-theme", document.body.classList.contains("dark-theme") ? "dark" : "light"); } catch (_) { /* Theme still works for this page view. */ }
    updateThemeLabel();
  });

  // Mobile navigation
  const menuToggle = byId("menuToggle");
  const mobileMenu = byId("mobileMenu");
  menuToggle?.addEventListener("click", () => {
    const opening = mobileMenu.hidden;
    mobileMenu.hidden = !opening;
    menuToggle.setAttribute("aria-expanded", String(opening));
    menuToggle.setAttribute("aria-label", opening ? "Close navigation menu" : "Open navigation menu");
  });
  mobileMenu?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      mobileMenu.hidden = true;
      menuToggle?.setAttribute("aria-expanded", "false");
      menuToggle?.setAttribute("aria-label", "Open navigation menu");
    });
  });

  // Contact links stay visible to match the reference header. Real destinations
  // activate as soon as the owner adds the WhatsApp number / Telegram URL.
  const isSecureUrl = (value) => typeof value === "string" && /^https:\/\//i.test(value.trim());
  const whatsappMessage = encodeURIComponent(config.admissionMessage || "Assalamu alaikum, I want to know about EZEE VISION CHAMPUA offline classes.");
  const whatsappNumber = String(config.whatsappNumber || "").replace(/\D/g, "");
  const whatsappUrl = isSecureUrl(config.socialLinks?.whatsapp)
    ? config.socialLinks.whatsapp.trim()
    : (whatsappNumber.length >= 10 ? `https://wa.me/${whatsappNumber}?text=${whatsappMessage}` : "");
  const telegramUrl = isSecureUrl(config.socialLinks?.telegram) ? config.socialLinks.telegram.trim() : "";

  const setSocial = (id, url, label) => {
    const element = byId(id);
    if (!element) return;
    if (isSecureUrl(url)) {
      element.href = url.trim();
      element.target = "_blank";
      element.rel = "noopener noreferrer";
      element.classList.remove("is-unconfigured");
      element.title = label;
    } else {
      element.href = "#contact";
      element.classList.add("is-unconfigured");
      element.title = `${label} — add its link in js/config.js`;
    }
  };
  setSocial("whatsappTop", whatsappUrl, "WhatsApp support");
  setSocial("telegramTop", telegramUrl, "Telegram channel");

  const admissionLink = byId("admissionLink");
  if (admissionLink) {
    if (whatsappUrl) {
      admissionLink.href = whatsappUrl;
      admissionLink.target = "_blank";
      admissionLink.rel = "noopener noreferrer";
      admissionLink.classList.remove("is-awaiting-contact");
    } else {
      admissionLink.href = "#contact";
      admissionLink.classList.add("is-awaiting-contact");
      admissionLink.title = "WhatsApp admission support will open once the coaching contact number is added.";
    }
  }

  // Recorded introduction playback. Place the real MP3 at the configured path.
  const introButton = byId("introButton");
  const audioStatus = byId("audioStatus");
  let introAudio = null;
  if (introButton && typeof Audio !== "undefined") {
    introAudio = new Audio(config.introAudio || "assets/audio/intro.mp3");
    introAudio.preload = "none";

    const setAudioPlaying = (playing) => {
      introButton.classList.toggle("is-playing", playing);
      introButton.setAttribute("aria-pressed", String(playing));
      introButton.setAttribute("aria-label", playing ? "Pause EZEE VISION CHAMPUA introduction" : "Play EZEE VISION CHAMPUA introduction");
      introButton.title = playing ? "Pause introduction" : "Listen to the introduction";
    };

    introAudio.addEventListener("playing", () => {
      setAudioPlaying(true);
      if (audioStatus) audioStatus.textContent = "Playing the EZEE VISION CHAMPUA introduction.";
    });
    introAudio.addEventListener("pause", () => setAudioPlaying(false));
    introAudio.addEventListener("ended", () => {
      setAudioPlaying(false);
      if (audioStatus) audioStatus.textContent = "Thank you for listening.";
    });
    introAudio.addEventListener("error", () => {
      setAudioPlaying(false);
      if (audioStatus) audioStatus.textContent = "The introduction recording will be available after intro.mp3 is added to assets/audio/.";
      introButton.title = "Introduction recording not added yet";
    });

    introButton.addEventListener("click", async () => {
      if (!introAudio.paused) {
        introAudio.pause();
        return;
      }
      try {
        await introAudio.play();
      } catch (error) {
        setAudioPlaying(false);
        if (audioStatus) audioStatus.textContent = "Add the recorded intro at assets/audio/intro.mp3 to activate playback.";
        introButton.title = "Add assets/audio/intro.mp3 to activate the introduction";
      }
    });
  } else if (introButton) {
    introButton.disabled = true;
    introButton.title = "Audio playback is not supported in this browser";
  }

  // Resource library: class-wise + subject-wise filters and search.
  const resourceGrid = byId("resourceGrid");
  const filterSelects = byId("resourceFilterSelects");
  const classSelect = byId("classFilter");
  const subjectSelect = byId("subjectFilter");
  const searchInput = byId("resourceSearch");
  const resourceCount = byId("resourceCount");
  let activeClass = "all";
  let activeSubject = "all";

  const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
  const safeFilePath = (path) => {
    const value = String(path || "").trim();
    if (!value || /^(?:javascript:|data:|vbscript:|\/\/)/i.test(value)) return "";
    if (/^https:\/\//i.test(value)) {
      try {
        const url = new URL(value);
        return url.protocol === "https:" ? url.href : "";
      } catch (_) { return ""; }
    }
    return value.replace(/^\/+/, "");
  };

  const validResources = resources.filter((item) => item && item.title && item.file && safeFilePath(item.file));
  const fillSelect = (select, values, allLabel) => {
    if (!select) return;
    const current = select.value || "all";
    select.innerHTML = `<option value="all">${allLabel}</option>`;
    values.forEach((value) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      select.appendChild(option);
    });
    select.value = values.includes(current) ? current : "all";
  };
  const updateSubjectOptions = () => {
    const scoped = activeClass === "all" ? validResources : validResources.filter((item) => item.className === activeClass);
    const subjects = [...new Set(scoped.map((item) => item.subject).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    fillSelect(subjectSelect, subjects, "All Subjects");
    activeSubject = subjectSelect?.value || "all";
  };
  if (validResources.length && filterSelects) {
    filterSelects.hidden = false;
    const classes = [...new Set(validResources.map((item) => item.className).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    fillSelect(classSelect, classes, "All Classes");
    updateSubjectOptions();
  }

  const cardHTML = (item) => {
    const file = safeFilePath(item.file);
    const meta = [item.className, item.subject, item.chapter].filter(Boolean).map(escapeHTML).join(" · ");
    const type = escapeHTML(item.type || "Study Resource");
    const desc = escapeHTML(item.description || "Free chapter-wise study resource.");
    const title = escapeHTML(item.title);
    const escapedFile = escapeHTML(file);
    const isExternalFile = /^https:\/\//i.test(file);
    const fileActions = isExternalFile
      ? `<a class="open-resource external-resource" href="${escapedFile}" target="_blank" rel="noopener noreferrer">Open PDF / Drive ↗</a>`
      : `<a class="open-resource" href="${escapedFile}" target="_blank" rel="noopener noreferrer">Open PDF ↗</a><a class="download-resource" href="${escapedFile}" download>↓ Download</a>`;
    return `<article class="resource-card">
      <div class="resource-card-top"><span class="resource-type">${type}</span><span class="free-tag">FREE</span></div>
      <h3>${title}</h3>
      <div class="resource-meta">${meta || "EZEE VISION CHAMPUA"}</div>
      <p class="resource-description">${desc}</p>
      <div class="resource-card-actions">${fileActions}</div>
    </article>`;
  };

  const renderResources = () => {
    if (!resourceGrid) return;
    const query = (searchInput?.value || "").trim().toLowerCase();
    const filtered = validResources.filter((item) => {
      const matchesClass = activeClass === "all" || item.className === activeClass;
      const matchesSubject = activeSubject === "all" || item.subject === activeSubject;
      const searchable = [item.title, item.className, item.subject, item.chapter, item.type, item.description].join(" ").toLowerCase();
      return matchesClass && matchesSubject && searchable.includes(query);
    });
    if (resourceCount) resourceCount.textContent = `${filtered.length} free resource${filtered.length === 1 ? "" : "s"}`;
    if (!validResources.length) {
      resourceGrid.innerHTML = `<div class="empty-state"><div class="empty-icon">▤</div><h3>Resources are being added</h3><p>Our chapter-wise Most Important Questions will appear here as soon as they are published.</p><span class="empty-note">FREE ACCESS · NO PAYMENT REQUIRED</span></div>`;
      return;
    }
    resourceGrid.innerHTML = filtered.length
      ? filtered.map(cardHTML).join("")
      : `<div class="no-results">No resources match your filters. Try another class, subject or chapter.</div>`;
  };

  classSelect?.addEventListener("change", () => {
    activeClass = classSelect.value;
    updateSubjectOptions();
    renderResources();
  });
  subjectSelect?.addEventListener("change", () => {
    activeSubject = subjectSelect.value;
    renderResources();
  });
  searchInput?.addEventListener("input", renderResources);
  renderResources();

  // Footer year and back-to-top control
  const year = byId("currentYear");
  if (year) year.textContent = String(new Date().getFullYear());
  const backToTop = byId("backToTop");
  const updateBackToTop = () => backToTop?.classList.toggle("visible", window.scrollY > 500);
  window.addEventListener("scroll", updateBackToTop, { passive: true });
  updateBackToTop();
  backToTop?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
})();
