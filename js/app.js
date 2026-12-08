(() => {
  "use strict";

  const config = window.EV_CONFIG || {};
  const resources = Array.isArray(window.EV_RESOURCES) ? window.EV_RESOURCES : [];
  const byId = (id) => document.getElementById(id);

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

  // Social profile links are hidden until real URLs are added in js/config.js.
  const setSocial = (id, url) => {
    const element = byId(id);
    if (!element || typeof url !== "string" || !/^https:\/\//i.test(url.trim())) return;
    element.href = url.trim();
    element.target = "_blank";
    element.rel = "noopener noreferrer";
    element.hidden = false;
  };
  setSocial("whatsappTop", config.socialLinks?.whatsapp);
  setSocial("telegramTop", config.socialLinks?.telegram);

  // Introduction audio: uses the user's own recording at the configured file path.
  const introButton = byId("introButton");
  const audioStatus = byId("audioStatus");
  let introAudio = null;
  let audioReady = false;
  if (introButton) {
    const audioPath = config.introAudio || "assets/audio/intro.mp3";
    introAudio = new Audio(audioPath);
    introAudio.preload = "none";
    introAudio.addEventListener("canplay", () => { audioReady = true; });
    introAudio.addEventListener("ended", () => {
      introButton.classList.remove("is-playing");
      introButton.setAttribute("aria-pressed", "false");
      if (audioStatus) audioStatus.textContent = "Thanks for listening!";
    });
    introAudio.addEventListener("error", () => {
      introButton.classList.remove("is-playing");
      introButton.setAttribute("aria-pressed", "false");
      if (audioStatus) audioStatus.textContent = "Add your recording as assets/audio/intro.mp3 to activate this introduction.";
    });
    introButton.addEventListener("click", async () => {
      if (!introAudio) return;
      if (!introAudio.paused) {
        introAudio.pause();
        introButton.classList.remove("is-playing");
        introButton.setAttribute("aria-pressed", "false");
        if (audioStatus) audioStatus.textContent = "Introduction paused.";
        return;
      }
      try {
        if (!audioReady) introAudio.load();
        await introAudio.play();
        introButton.classList.add("is-playing");
        introButton.setAttribute("aria-pressed", "true");
        if (audioStatus) audioStatus.textContent = "Playing the EZEE VISION CHAMPUA introduction…";
      } catch (error) {
        introButton.classList.remove("is-playing");
        introButton.setAttribute("aria-pressed", "false");
        if (audioStatus) audioStatus.textContent = "Add your recording as assets/audio/intro.mp3 to activate this introduction.";
      }
    });
  }

  // Resource library and filters
  const resourceGrid = byId("resourceGrid");
  const filterRow = byId("filterRow");
  const searchInput = byId("resourceSearch");
  const resourceCount = byId("resourceCount");
  let activeFilter = "all";

  const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
  const safeFilePath = (path) => {
    const value = String(path || "").trim();
    if (!value || /^(?:javascript:|data:|https?:\/\/)/i.test(value)) return "";
    return value.replace(/^\/+/, "");
  };

  const validResources = resources.filter((item) => item && item.title && item.file && safeFilePath(item.file));
  const classes = [...new Set(validResources.map((item) => item.className).filter(Boolean))];
  if (validResources.length && filterRow) {
    filterRow.hidden = false;
    classes.forEach((className) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "filter-chip";
      chip.dataset.filter = className;
      chip.textContent = className;
      filterRow.appendChild(chip);
    });
  }

  const cardHTML = (item) => {
    const file = safeFilePath(item.file);
    const meta = [item.className, item.subject, item.chapter].filter(Boolean).map(escapeHTML).join(" · ");
    const type = escapeHTML(item.type || "Study Resource");
    const desc = escapeHTML(item.description || "Free chapter-wise study resource.");
    const title = escapeHTML(item.title);
    const escapedFile = escapeHTML(file);
    return `<article class="resource-card">
      <div class="resource-card-top"><span class="resource-type">${type}</span><span class="free-tag">FREE</span></div>
      <h3>${title}</h3>
      <div class="resource-meta">${meta || "EZEE VISION CHAMPUA"}</div>
      <p class="resource-description">${desc}</p>
      <div class="resource-card-actions">
        <a class="open-resource" href="${escapedFile}" target="_blank" rel="noopener noreferrer">Open PDF ↗</a>
        <a class="download-resource" href="${escapedFile}" download>↓ Download</a>
      </div>
    </article>`;
  };

  const renderResources = () => {
    if (!resourceGrid) return;
    const query = (searchInput?.value || "").trim().toLowerCase();
    const filtered = validResources.filter((item) => {
      const matchesFilter = activeFilter === "all" || item.className === activeFilter;
      const searchable = [item.title, item.className, item.subject, item.chapter, item.type, item.description].join(" ").toLowerCase();
      return matchesFilter && searchable.includes(query);
    });
    if (resourceCount) resourceCount.textContent = `${filtered.length} free resource${filtered.length === 1 ? "" : "s"}`;
    if (!validResources.length) {
      resourceGrid.innerHTML = `<div class="empty-state"><div class="empty-icon">▤</div><h3>Resources are being added</h3><p>Our chapter-wise Most Important Questions will appear here as soon as they are published.</p><span class="empty-note">FREE ACCESS · NO PAYMENT REQUIRED</span></div>`;
      return;
    }
    resourceGrid.innerHTML = filtered.length
      ? filtered.map(cardHTML).join("")
      : `<div class="no-results">No resources match your search. Try another chapter or class.</div>`;
  };

  filterRow?.addEventListener("click", (event) => {
    const chip = event.target.closest("button[data-filter]");
    if (!chip) return;
    activeFilter = chip.dataset.filter;
    filterRow.querySelectorAll(".filter-chip").forEach((button) => button.classList.toggle("active", button === chip));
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
