(() => {
  "use strict";
  const config = window.EV_CONFIG || {};
  const resources = Array.isArray(window.EV_RESOURCES) ? window.EV_RESOURCES : [];
  const backendBase = String(config.pdfBackendUrl || "").trim().replace(/\/$/, "");
  const driveRootFolderId = String(config.driveRootFolderId || "").trim();
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);
  const validClasses = [6, 7, 8, 9, 10];
  const subjectDefs = [
    { id: "mathematics", name: "Mathematics", short: "Mathematics", icon: "∑", note: "Concepts · Formulae · Practice", color: "mathematics", cover: "assets/vistaar-books/vistaar-mathematics.webp", detail: "Chapter-wise important questions, formula-based practice and exam-focused revision." },
    { id: "science", name: "Science", short: "Science", icon: "⚛", note: "Concepts · Understanding · Practice", color: "science", cover: "assets/vistaar-books/vistaar-science.webp", detail: "Concept clarity, competency-based questions and structured chapter revision." },
    { id: "sst", name: "Social Science", short: "SST", icon: "🌍", note: "History · Geography · Civics", color: "sst", cover: "assets/vistaar-books/vistaar-social-science.webp", detail: "History, Geography and Civics practice with chapter-wise exam preparation." }
  ];
  const escapeHTML = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const normalSubject = (v) => {
    const s = String(v || "").toLowerCase().trim();
    if (["sst", "social science", "social-science", "social_science"].includes(s)) return "sst";
    if (s === "science") return "science";
    if (["math", "maths", "mathematics"].includes(s)) return "mathematics";
    return s;
  };
  const DRIVE_FOLDER_MIME = "application/vnd.google-apps.folder";
  const isDriveFolder = (item) => item?.mimeType === DRIVE_FOLDER_MIME || item?.type === "folder";
  const isDrivePdf = (item) => item?.mimeType === "application/pdf" || /\.pdf$/i.test(String(item?.name || ""));
  const normalFolderName = (value) => String(value || "").trim().toLowerCase().replace(/[\s_-]+/g, "");
  const formatFileSize = (value) => {
    const bytes = Number(value || 0);
    if (!bytes) return "PDF study material";
    if (bytes < 1024) return `${bytes} B PDF`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB PDF`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB PDF`;
  };
  const DRIVE_LIST_CACHE_TTL = 45_000;
  const driveFolderMemoryCache = new Map();
  async function listDriveFolder(parentId, options = {}) {
    if (!backendBase) throw new Error("Cloudflare PDF service URL is not configured.");
    if (!parentId) throw new Error("Google Drive folder ID is missing.");
    const cacheKey = `ev-drive-list-v1:${backendBase}:${parentId}`;
    const now = Date.now();
    if (!options.force) {
      const memoryHit = driveFolderMemoryCache.get(cacheKey);
      if (memoryHit && now - memoryHit.savedAt < DRIVE_LIST_CACHE_TTL) return memoryHit.files;
      try {
        const stored = JSON.parse(sessionStorage.getItem(cacheKey) || "null");
        if (stored && Array.isArray(stored.files) && now - Number(stored.savedAt || 0) < DRIVE_LIST_CACHE_TTL) {
          driveFolderMemoryCache.set(cacheKey, stored);
          return stored.files;
        }
      } catch (_) {}
    }
    const endpoint = `${backendBase}/api/list?parentId=${encodeURIComponent(parentId)}`;
    const response = await fetch(endpoint, { method: "GET", credentials: "omit", cache: "no-store" });
    let payload;
    try { payload = await response.json(); }
    catch (_) { throw new Error(`Drive service returned an unreadable response (${response.status}).`); }
    if (!response.ok || payload?.success !== true) {
      throw new Error(payload?.error || `Drive service returned ${response.status}.`);
    }
    const files = Array.isArray(payload.files) ? payload.files : (Array.isArray(payload.items) ? payload.items : []);
    const cacheValue = { savedAt: Date.now(), files };
    driveFolderMemoryCache.set(cacheKey, cacheValue);
    try { sessionStorage.setItem(cacheKey, JSON.stringify(cacheValue)); } catch (_) {}
    return files;
  }
  const getClass = () => Number(params.get("class"));
  const getSubject = () => subjectDefs.find((s) => s.id === normalSubject(params.get("subject")));
  const backLink = (href, label = "Back") => `<a class="portal-back-link" href="${href}"><span aria-hidden="true">←</span> ${label}</a>`;
  const titleBlock = (eyebrow, title, description, className = "") => `<div class="portal-heading ${className}"><span class="portal-eyebrow">${eyebrow}</span><h1>${title}</h1><p>${description}</p></div>`;

  // Shared header behaviour across the dedicated library pages.
  const header = document.querySelector(".site-header");
  const syncHeader = () => {
    if (!header) return;
    const height = Math.ceil(header.getBoundingClientRect().height);
    if (height > 0) {
      document.documentElement.style.setProperty("--ev-header-height", `${height}px`);
      document.body.style.paddingTop = `${height}px`;
    }
  };
  syncHeader();
  if (header && "ResizeObserver" in window) new ResizeObserver(syncHeader).observe(header);
  window.addEventListener("resize", syncHeader, { passive: true });
  window.addEventListener("load", syncHeader, { once: true });

  const themeToggle = $("themeToggle");
  try { if (localStorage.getItem("ev-theme") === "dark") document.body.classList.add("dark-theme"); } catch (_) {}
  const updateThemeLabel = () => themeToggle?.setAttribute("aria-label", document.body.classList.contains("dark-theme") ? "Switch to light mode" : "Switch to dark mode");
  updateThemeLabel();
  themeToggle?.addEventListener("click", () => {
    document.body.classList.toggle("dark-theme");
    try { localStorage.setItem("ev-theme", document.body.classList.contains("dark-theme") ? "dark" : "light"); } catch (_) {}
    updateThemeLabel();
  });
  const menuToggle = $("menuToggle");
  const mobileMenu = $("mobileMenu");
  menuToggle?.addEventListener("click", () => {
    const open = mobileMenu.hidden;
    mobileMenu.hidden = !open;
    menuToggle.setAttribute("aria-expanded", String(open));
  });
  mobileMenu?.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => {
    mobileMenu.hidden = true;
    menuToggle?.setAttribute("aria-expanded", "false");
  }));
  const waNumber = String(config.whatsappNumber || "918917225693").replace(/\D/g, "");
  const waMessage = encodeURIComponent(config.admissionMessage || "Assalamu alaikum, I need help with EZEE VISION CHAMPUA study materials.");
  const waURL = `https://wa.me/${waNumber}?text=${waMessage}`;
  const tgURL = config.socialLinks?.telegram || "https://t.me/ezeevisionchampua";
  const waTop = $("whatsappTop"); if (waTop) waTop.href = waURL;
  const tgTop = $("telegramTop"); if (tgTop) tgTop.href = tgURL;
  const year = $("currentYear"); if (year) year.textContent = String(new Date().getFullYear());

  const page = document.body.dataset.portalPage || location.pathname.split("/").pop().replace(/\.html$/i, "");
  const content = $("portalContent");
  const cls = getClass();
  const subject = getSubject();

  function renderClassPage() {
    if (!validClasses.includes(cls)) { location.replace("index.html#resources"); return; }
    document.title = `Class ${cls} VISTAAR MIQ Books | EZEE VISION CHAMPUA`;
    $("portalBreadcrumb").innerHTML = `<a href="index.html">Home</a><i>›</i><a href="index.html#resources">Choose Class</a><i>›</i><b>Class ${cls}</b>`;
    const cards = subjectDefs.map((item, index) => {
      const subjectUrl = `subject.html?class=${cls}&subject=${item.id}`;
      const accessUrl = `materials.html?class=${cls}&subject=${item.id}`;
      return `<article class="portal-book-card subject-${item.color}">
        <a class="portal-book-cover-link" href="${subjectUrl}" aria-label="View ${item.name} VISTAAR book details">
          <div class="portal-book-cover-frame">
            <img class="portal-book-cover" src="${item.cover}" alt="VISTAAR ${item.name} book cover" loading="${index === 0 ? "eager" : "lazy"}" decoding="async">
            <span class="portal-book-class-label">CLASS ${cls}</span>
            <span class="portal-book-series-label">VISTAAR MIQ</span>
          </div>
        </a>
        <div class="portal-book-body">
          <span class="portal-book-subject">${item.name}</span>
          <h2>VISTAAR ${item.name}</h2>
          <p>Class ${cls} · E-book (PDF)</p>
          <div class="portal-book-price-row"><del>₹199</del><span class="portal-free-badge"><i>✦</i> FREE</span><small>STUDENT ACCESS</small></div>
          <div class="portal-book-actions">
            <a class="portal-book-access" href="${accessUrl}">Access <span aria-hidden="true">↗</span></a>
            <a class="portal-book-details" href="${subjectUrl}">Details</a>
          </div>
        </div>
      </article>`;
    }).join("");
    $("portalContent").innerHTML = `${backLink("index.html#resources", "Back to Choose Class")}
      ${titleBlock("VISTAAR MIQ · FREE STUDY LIBRARY", `CLASS ${cls} <span>BOOK COLLECTION</span>`, "Choose your subject book. Access opens the chapter-wise study PDFs; Details shows what is included.")}
      <section class="portal-book-grid" aria-label="Class ${cls} VISTAAR subject books">${cards}</section>
      <div class="portal-info-strip"><span>✦</span> 3 SUBJECT BOOKS <i></i> FREE STUDY ACCESS <i></i> CLASS ${cls}</div>`;
  }

  function renderSubjectPage() {
    if (!validClasses.includes(cls) || !subject) { location.replace("index.html#resources"); return; }
    document.title = `${subject.name} VISTAAR MIQ Details · Class ${cls} | EZEE VISION CHAMPUA`;
    $("portalBreadcrumb").innerHTML = `<a href="index.html">Home</a><i>›</i><a href="class.html?class=${cls}">Class ${cls}</a><i>›</i><b>${subject.name} Details</b>`;
    $("portalContent").innerHTML = `${backLink(`class.html?class=${cls}`, `Back to Class ${cls}`)}
      ${titleBlock(`CLASS ${cls} · VISTAAR MIQ SERIES`, `${subject.name.toUpperCase()} <span>BOOK DETAILS</span>`, "A focused study collection by EZEE VISION CHAMPUA. Open Access to read the available chapter PDFs.", "portal-subject-heading")}
      <section class="portal-book-detail-card subject-${subject.color}">
        <div class="portal-book-detail-cover"><img src="${subject.cover}" alt="VISTAAR ${subject.name} book cover"><span class="portal-book-class-label">CLASS ${cls}</span></div>
        <div class="portal-book-detail-copy">
          <span class="portal-book-detail-kicker">EZEE VISION CHAMPUA PRESENTS</span>
          <h2>VISTAAR MIQ <em>${subject.name.toUpperCase()}</em></h2>
          <p>${escapeHTML(subject.detail)}</p>
          <ul><li>Chapter-wise Most Important Questions</li><li>Competency-based practice</li><li>Exam-oriented revision material</li></ul>
          <div class="portal-book-price-row"><del>₹199</del><span class="portal-free-badge"><i>✦</i> FREE</span><small>CLASS ${cls} ACCESS</small></div>
          <a class="portal-primary-button portal-detail-access" href="materials.html?class=${cls}&subject=${subject.id}">Access Study Materials <span>↗</span></a>
        </div>
      </section>
      <div class="portal-info-strip"><span>✦</span> ${subject.name.toUpperCase()} <i></i> CLASS ${cls} <i></i> VISTAAR MIQ</div>`;
  }

  async function renderMaterialsPage() {
    if (!validClasses.includes(cls) || !subject) { location.replace("index.html#resources"); return; }
    document.title = `${subject.name} Class ${cls} Study Materials | EZEE VISION CHAMPUA`;
    $("portalBreadcrumb").innerHTML = `<a href="index.html">Home</a><i>›</i><a href="class.html?class=${cls}">Class ${cls}</a><i>›</i><a href="subject.html?class=${cls}&subject=${subject.id}">${subject.name}</a><i>›</i><b>Study Materials</b>`;

    const initialKind = params.get("type") === "short-notes" ? "short-notes" : "miq";
    const shell = () => `${backLink(`subject.html?class=${cls}&subject=${subject.id}`, `Back to ${subject.name}`)}
      ${titleBlock(`CLASS ${cls} · ${subject.name.toUpperCase()}`, `VISTAAR MIQ <span>& SHORT NOTES</span>`, "Choose the study format you need. Your chapter PDFs open inside the EZEE VISION CHAMPUA reader portal.")}
      <div class="portal-series-mini"><b>VISTAAR</b><span>MIQ · SHORT NOTES · QUICK REVISION</span><small>EZEE VISION CHAMPUA</small></div>
      <div class="portal-resource-tabs" role="tablist" aria-label="Choose study material type">
        <button class="portal-resource-tab${initialKind === "miq" ? " is-active" : ""}" id="miqResourceTab" type="button" role="tab" aria-selected="${initialKind === "miq"}" data-resource-kind="miq">
          <span class="portal-resource-tab-title">VISTAAR MIQ</span><small>Most Important Questions</small>
        </button>
        <button class="portal-resource-tab${initialKind === "short-notes" ? " is-active" : ""}" id="shortNotesResourceTab" type="button" role="tab" aria-selected="${initialKind === "short-notes"}" data-resource-kind="short-notes">
          <span class="portal-resource-tab-title">SHORT NOTES</span><small>Quick chapter revision</small>
        </button>
      </div>
      <section class="portal-chapter-search-panel" role="search" aria-label="Search study materials">
        <label class="portal-chapter-search-label" for="chapterSearchInput">FIND YOUR CHAPTER</label>
        <div class="portal-chapter-search-field">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"></circle><path d="m16 16 5 5"></path></svg>
          <input id="chapterSearchInput" type="search" autocomplete="off" placeholder="Search any chapter…" aria-label="Search any chapter">
          <button id="chapterSearchClear" type="button" aria-label="Clear chapter search" hidden>×</button>
        </div>
        <div class="portal-chapter-search-tip" id="chapterSearchTip" hidden>
          <span class="portal-search-tip-pointer" aria-hidden="true">↑</span>
          <div><b>Quick tip</b><p>If you want any chapter, search here.</p></div>
          <button id="chapterSearchTipDismiss" type="button" aria-label="Dismiss search tip">Got it</button>
        </div>
        <p class="portal-chapter-search-count" id="chapterSearchCount" aria-live="polite"></p>
      </section>
      <div class="portal-material-list" id="portalMaterialList" aria-live="polite"></div>
      <div class="portal-search-empty" id="portalSearchEmpty" hidden><b>No chapter found</b><span>Try another chapter name or clear your search.</span></div>
      <p class="portal-reader-note">All available PDFs open inside this website. Original Google Drive links are not displayed to students.</p>`;

    $("portalContent").innerHTML = shell() + `<div class="portal-coming-soon"><span class="portal-coming-icon">◌</span><small>CONNECTING TO THE PRIVATE LIBRARY</small><h2>Loading ${escapeHTML(subject.name)} materials…</h2><p>Fetching VISTAAR MIQ and Short Notes PDFs from the EZEE VISION CHAMPUA Google Drive library.</p></div>`;

    try {
      if (!driveRootFolderId) throw new Error("Google Drive main folder ID is not configured in js/config.js.");

      // Locate Class N directly under the approved Drive root folder.
      const rootItems = await listDriveFolder(driveRootFolderId);
      const expectedClassName = normalFolderName(`Class ${cls}`);
      const classFolder = rootItems.find((item) => isDriveFolder(item) && normalFolderName(item.name) === expectedClassName);
      if (!classFolder) {
        $("portalContent").innerHTML = shell() + `<div class="portal-coming-soon"><span class="portal-coming-icon">✦</span><small>VISTAAR STUDY LIBRARY</small><h2>Class ${cls} folder is not available yet</h2><p>The Class ${cls} folder was not found in the configured Google Drive library.</p><span class="coming-soon-pill">COMING SOON</span></div>`;
        return;
      }

      // Locate the chosen subject folder inside the selected class folder.
      const classItems = await listDriveFolder(classFolder.id);
      const subjectFolder = classItems.find((item) => isDriveFolder(item) && normalSubject(item.name) === subject.id);
      if (!subjectFolder) {
        $("portalContent").innerHTML = shell() + `<div class="portal-coming-soon"><span class="portal-coming-icon">✦</span><small>VISTAAR STUDY LIBRARY</small><h2>${escapeHTML(subject.name)} materials are coming soon</h2><p>The ${escapeHTML(subject.name)} folder has not been added inside Class ${cls} yet.</p><span class="coming-soon-pill">COMING SOON</span></div>`;
        return;
      }

      // Legacy MIQ PDFs stay directly inside the subject folder. Short Notes are
      // automatically discovered inside a child folder named "Short Notes" or "Notes".
      const subjectItems = await listDriveFolder(subjectFolder.id);
      const directPdfs = subjectItems.filter(isDrivePdf);
      const shortNameMatch = (name) => {
        const key = normalFolderName(name);
        return key === "notes" || key === "shortnote" || key === "shortnotes" || key.startsWith("shortnotespdf");
      };
      const shortNotesFolders = subjectItems.filter((item) => isDriveFolder(item) && shortNameMatch(item.name));
      const shortFolderResults = await Promise.all(shortNotesFolders.map((folder) => listDriveFolder(folder.id)));
      const shortFolderPdfs = shortFolderResults.flat().filter(isDrivePdf);
      const isShortNamedPdf = (file) => /short[\s_-]*notes?/i.test(String(file.name || ""));
      const shortNotesPdfs = [...new Map([...shortFolderPdfs, ...directPdfs.filter(isShortNamedPdf)].map((file) => [file.id, file])).values()];
      const miqPdfs = directPdfs.filter((file) => !isShortNamedPdf(file));
      const sortPdfs = (files) => files.sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), undefined, { numeric: true, sensitivity: "base" }));
      sortPdfs(miqPdfs);
      sortPdfs(shortNotesPdfs);

      $("portalContent").innerHTML = shell();
      const listNode = $("portalMaterialList");
      const searchInput = $("chapterSearchInput");
      const clearSearch = $("chapterSearchClear");
      const searchCount = $("chapterSearchCount");
      const emptyState = $("portalSearchEmpty");
      const tip = $("chapterSearchTip");
      const tipDismiss = $("chapterSearchTipDismiss");
      const hintKey = "ev-vistaar-chapter-search-tip-v1";
      const dismissTip = () => {
        if (tip) tip.hidden = true;
        try { localStorage.setItem(hintKey, "seen"); } catch (_) {}
      };
      try { if (!localStorage.getItem(hintKey) && tip) tip.hidden = false; } catch (_) { if (tip) tip.hidden = false; }
      tipDismiss?.addEventListener("click", dismissTip);
      searchInput?.addEventListener("focus", dismissTip, { once: true });

      let activeKind = initialKind;
      let currentCards = [];
      const renderSelectedKind = (kind) => {
        activeKind = kind === "short-notes" ? "short-notes" : "miq";
        const selected = activeKind === "short-notes" ? shortNotesPdfs : miqPdfs;
        document.querySelectorAll("[data-resource-kind]").forEach((button) => {
          const active = button.dataset.resourceKind === activeKind;
          button.classList.toggle("is-active", active);
          button.setAttribute("aria-selected", String(active));
        });
        if (searchInput) {
          searchInput.value = "";
          searchInput.placeholder = activeKind === "short-notes" ? "Search a short-notes chapter…" : "Search an MIQ chapter…";
        }
        if (clearSearch) clearSearch.hidden = true;
        if (activeKind === "short-notes") {
          listNode.innerHTML = selected.length ? "" : `<div class="portal-coming-soon portal-short-notes-empty"><span class="portal-coming-icon">✎</span><small>SHORT NOTES LIBRARY</small><h2>Short Notes will appear here</h2><p>Quick-revision PDFs for ${escapeHTML(subject.name)} will show here as soon as they are uploaded to the Short Notes folder.</p><span class="coming-soon-pill">COMING SOON</span></div>`;
        } else {
          listNode.innerHTML = selected.length ? "" : `<div class="portal-coming-soon"><span class="portal-coming-icon">✦</span><small>VISTAAR MIQ SERIES</small><h2>Chapter materials are coming soon</h2><p>Class ${cls} ${escapeHTML(subject.name)} MIQ PDFs will appear here when uploaded to the subject folder in Google Drive.</p><span class="coming-soon-pill">COMING SOON</span></div>`;
        }
        currentCards = selected.map((file) => {
          const title = String(file.name || "Study Material").replace(/\.pdf$/i, "");
          const typeParam = activeKind === "short-notes" ? "short-notes" : "miq";
          const link = `pdf.html?fileId=${encodeURIComponent(file.id)}&class=${cls}&subject=${encodeURIComponent(subject.id)}&type=${typeParam}&title=${encodeURIComponent(title)}`;
          return `<article class="portal-material-card is-available" data-chapter-search="${escapeHTML(title.toLocaleLowerCase())}"><span class="portal-material-icon">▤</span><div class="portal-material-copy"><small>${activeKind === "short-notes" ? "SHORT NOTES · QUICK REVISION PDF" : "VISTAAR MIQ SERIES · CHAPTER-WISE PDF"}</small><h3>${escapeHTML(title)}</h3><p>${escapeHTML(formatFileSize(file.size))} · EZEE VISION CHAMPUA</p></div><a class="portal-material-action" href="${link}">READ ONLINE ↗</a></article>`;
        });
        if (selected.length) listNode.innerHTML = currentCards.join("");
        if (emptyState) emptyState.hidden = true;
        filterChapters();
        if (activeKind === "short-notes") {
          try { history.replaceState(null, "", `${location.pathname}${location.search.replace(/([?&])type=[^&]*/i, "$1").replace(/[?&]$/, "")}${location.search.includes("?") ? "&" : "?"}type=short-notes`); } catch (_) {}
        } else {
          try {
            const cleaned = location.search.replace(/([?&])type=[^&]*/i, "$1").replace(/[?&]$/, "");
            history.replaceState(null, "", `${location.pathname}${cleaned}`);
          } catch (_) {}
        }
      };

      const filterChapters = () => {
        const query = String(searchInput?.value || "").trim().toLocaleLowerCase();
        const terms = query.split(/\s+/).filter(Boolean);
        let visible = 0;
        const cards = Array.from(listNode.querySelectorAll("[data-chapter-search]"));
        cards.forEach((card) => {
          const titleText = String(card.dataset.chapterSearch || "");
          const match = !terms.length || terms.every((term) => titleText.includes(term));
          card.classList.toggle("is-search-hidden", !match);
          if (match) visible++;
        });
        if (clearSearch) clearSearch.hidden = !query;
        if (emptyState) {
          emptyState.hidden = visible !== 0 || cards.length === 0;
          if (visible === 0 && cards.length) emptyState.hidden = false;
        }
        if (searchCount) searchCount.textContent = query ? `${visible} of ${cards.length} chapters found` : `${cards.length} ${cards.length === 1 ? "chapter" : "chapters"} available`;
      };
      searchInput?.addEventListener("input", () => { dismissTip(); filterChapters(); });
      clearSearch?.addEventListener("click", () => { if (searchInput) { searchInput.value = ""; filterChapters(); searchInput.focus(); } });
      $("miqResourceTab")?.addEventListener("click", () => renderSelectedKind("miq"));
      $("shortNotesResourceTab")?.addEventListener("click", () => renderSelectedKind("short-notes"));
      renderSelectedKind(initialKind);
    } catch (error) {
      const message = error?.message || "Unable to connect to the Google Drive library.";
      $("portalContent").innerHTML = shell() + `<div class="portal-coming-soon portal-api-error"><span class="portal-coming-icon">!</span><small>LIBRARY CONNECTION</small><h2>Unable to load materials</h2><p>${escapeHTML(message)}</p><button class="portal-primary-button" id="retryDriveMaterials" type="button">Try again ↻</button></div>`;
      $("retryDriveMaterials")?.addEventListener("click", () => renderMaterialsPage());
    }
  }

  // Public PDF reader: no Google Drive URL is exposed to the browser. The Worker must
  // return a server-stamped PDF. This canvas reader avoids the native PDF toolbar.
  let currentMaterial = null;
  let currentUser = null;
  let auth = null;
  let firebaseReady = false;
  let pdfDocument = null;
  let pageNumber = 1;
  let zoomFactor = 1;
  let basePdfBytes = null;
  let readerMode = "slide";
  let scrollPageObserver = null;
  const scrollPageTasks = new Map();
  const setNotice = (text, error = false) => {
    const node = $("pdfPortalNotice"); if (!node) return;
    node.textContent = text || "";
    node.hidden = !text;
    node.classList.toggle("is-error", error);
  };
  function getFirebaseConfig() {
    const f = config.firebase || {};
    return Boolean(f.enabled && f.apiKey && f.authDomain && f.projectId && f.appId);
  }
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script"); script.src = src; script.onload = resolve; script.onerror = reject; document.head.appendChild(script);
    });
  }
  async function initFirebase() {
    if (!getFirebaseConfig()) return false;
    try {
      if (!window.firebase) await loadScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
      if (!window.firebase?.auth) await loadScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js");
      if (!window.firebase.apps.length) window.firebase.initializeApp(config.firebase);
      auth = window.firebase.auth();
      auth.onAuthStateChanged((user) => { currentUser = user || null; refreshPdfActions(); });
      firebaseReady = true;
      return true;
    } catch (_) { setNotice("Unable to initialize student sign-in. Check Firebase configuration and internet connection.", true); return false; }
  }
  function refreshPdfActions() {
    const login = $("pdfLoginButton"); const download = $("pdfDownloadButton"); const state = $("pdfUserState");
    if (!login || !download) return;
    login.hidden = Boolean(currentUser);
    download.hidden = !currentUser;
    download.disabled = !backendBase || !currentMaterial || !String(config.pdfDownloadEndpoint || "").trim();
    if (state) state.textContent = currentUser
      ? (String(config.pdfDownloadEndpoint || "").trim() ? "Signed in · Download ready" : "Signed in · Download setup pending")
      : "Public reading · Guest access";
  }
  function openSignIn() {
    const modal = $("signInModal"); if (!modal) return;
    modal.hidden = false; document.body.classList.add("modal-open");
    const submit = $("studentSignInSubmit"); const mobile = $("studentMobile"); const password = $("studentPassword");
    if (!getFirebaseConfig()) {
      $("signInStatus").textContent = "Public reading is available. Student downloads will activate after Firebase Authentication is configured.";
      submit.disabled = true; mobile.disabled = true; password.disabled = true;
    } else {
      submit.disabled = false; mobile.disabled = false; password.disabled = false;
      $("signInStatus").textContent = "Enter your registered mobile number and password.";
      initFirebase();
    }
  }
  function closeSignIn() { const modal = $("signInModal"); if (modal) modal.hidden = true; document.body.classList.remove("modal-open"); }
  document.querySelectorAll("[data-close-signin]").forEach((node) => node.addEventListener("click", closeSignIn));
  $("pdfLoginButton")?.addEventListener("click", openSignIn);
  $("studentSignInForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!firebaseReady && !(await initFirebase())) { $("signInStatus").textContent = "Firebase setup is not complete yet; public reading still works."; return; }
    const digits = String($("studentMobile").value || "").replace(/\D/g, "");
    const country = String(config.firebase.countryCode || "91").replace(/\D/g, "");
    const mobile = digits.length === 10 ? `${country}${digits}` : digits;
    const password = String($("studentPassword").value || "");
    if (mobile.length < 10 || !password) { $("signInStatus").textContent = "Enter a valid mobile number and password."; return; }
    const domain = String(config.firebase.loginDomain || "students.ezeevision.local").replace(/^@/, "");
    const button = $("studentSignInSubmit"); button.disabled = true; button.textContent = "Signing in…";
    try {
      const result = await auth.signInWithEmailAndPassword(`${mobile}@${domain}`, password);
      currentUser = result.user; closeSignIn(); refreshPdfActions();
      setNotice(String(config.pdfDownloadEndpoint || "").trim()
        ? "Signed in. Your secure download option is available."
        : "Signed in. The secure stamped-download service is still being configured; reading remains available.");
    } catch (error) {
      $("signInStatus").textContent = error?.code === "auth/wrong-password" || error?.code === "auth/invalid-credential" ? "Mobile number or password is incorrect." : "Sign-in failed. Please check your details.";
    } finally { button.disabled = false; button.textContent = "Sign in securely"; }
  });

  async function loadPdf() {
    const staticId = params.get("id");
    const staticMaterial = resources.find((r) => String(r.id) === String(staticId));
    const idFromDrive = String(params.get("fileId") || staticMaterial?.fileId || "").trim();
    if (!idFromDrive || staticMaterial?.status === "coming-soon") {
      currentMaterial = null;
      $("pdfPortalHeading").textContent = "Material not available";
      setNotice("This material is not available yet. Please return to the chapter list.", true);
      $("pdfCanvasStage").hidden = true;
      refreshPdfActions();
      return;
    }

    const classNumber = String(params.get("class") || (String(staticMaterial?.className || "").match(/(\d+)/)?.[1]) || cls || "6");
    const subjectId = normalSubject(params.get("subject") || staticMaterial?.subject || "sst");
    const actualSubject = subjectDefs.find((item) => item.id === subjectId) || subjectDefs[0];
    const materialTitle = String(params.get("title") || staticMaterial?.chapter || staticMaterial?.title || "Study Material");
    const materialType = params.get("type") === "short-notes" ? "short-notes" : "miq";
    currentMaterial = {
      ...(staticMaterial || {}),
      id: staticMaterial?.id || idFromDrive,
      fileId: idFromDrive,
      className: `Class ${classNumber}`,
      subject: actualSubject.short,
      materialType,
      chapter: materialTitle,
      title: materialTitle,
      description: staticMaterial?.description || (materialType === "short-notes" ? "Read this quick-revision Short Notes PDF inside the EZEE VISION CHAMPUA reader portal." : "Read this chapter-wise VISTAAR MIQ PDF inside the EZEE VISION CHAMPUA reader portal.")
    };

    document.title = `${materialTitle} | EZEE VISION CHAMPUA`;
    const breadcrumb = $("portalBreadcrumb");
    const materialKindLabel = materialType === "short-notes" ? "SHORT NOTES · QUICK REVISION" : "VISTAAR MIQ SERIES";
    const materialsReturnUrl = `materials.html?class=${encodeURIComponent(classNumber)}&subject=${actualSubject.id}${materialType === "short-notes" ? "&type=short-notes" : ""}`;
    if (breadcrumb) breadcrumb.innerHTML = `<a href="index.html">Home</a><i>›</i><a href="class.html?class=${encodeURIComponent(classNumber)}">Class ${escapeHTML(classNumber)}</a><i>›</i><a href="subject.html?class=${encodeURIComponent(classNumber)}&subject=${actualSubject.id}">${actualSubject.name}</a><i>›</i><a href="${materialsReturnUrl}">${materialType === "short-notes" ? "SHORT NOTES" : "VISTAAR MIQ"}</a><i>›</i><b>PDF Reader</b>`;
    $("pdfPortalMeta").textContent = `CLASS ${classNumber} · ${actualSubject.name.toUpperCase()} · ${materialKindLabel}`;
    const backToMaterials = $("pdfBackToMaterials");
    if (backToMaterials) backToMaterials.href = materialsReturnUrl;
    $("pdfPortalHeading").textContent = materialTitle;
    $("pdfPortalDescription").textContent = currentMaterial.description;
    refreshPdfActions();

    if (!backendBase) {
      $("pdfCanvasStage").hidden = true;
      setNotice("The secure PDF delivery service is not connected. Configure the Cloudflare Worker URL in js/config.js.", true);
      return;
    }

    try {
      setNotice("Preparing your watermarked study material…");
      const response = await fetch(`${backendBase}/api/pdf?id=${encodeURIComponent(idFromDrive)}`, { credentials: "omit", cache: "no-store" });
      if (!response.ok) {
        let detail = "";
        try { const payload = await response.json(); detail = payload?.error || ""; } catch (_) {}
        throw new Error(detail || (response.status === 404 ? "The PDF was not found in the approved private Drive library." : `PDF service returned ${response.status}. Check Worker authorization and Drive access.`));
      }
      const contentType = response.headers.get("Content-Type") || "";
      if (!contentType.toLowerCase().includes("application/pdf")) throw new Error("The PDF service did not return a PDF file.");
      basePdfBytes = new Uint8Array(await response.arrayBuffer());
      if (!window.pdfjsLib) await loadScript("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js");
      if (!window.pdfjsLib) throw new Error("PDF reader library could not be loaded.");
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
      pdfDocument = await window.pdfjsLib.getDocument({ data: basePdfBytes }).promise;
      pageNumber = 1; zoomFactor = 1;
      $("pdfTotalPages").textContent = String(pdfDocument.numPages);
      $("pdfPageCount").hidden = false;
      $("pdfCanvasStage").hidden = false;
      $("pdfScrollStage").hidden = true;
      setReaderMode("slide");
      await renderPdfPage();
      setNotice("");
    } catch (error) {
      $("pdfCanvasStage").hidden = true;
      setNotice(error.message || "Unable to load this PDF. Please try again later.", true);
    }
  }

  function watermarkMarkup() {
    const marks = Array.from({ length: 18 }, () => `<span>EZEE VISION CHAMPUA</span>`).join("");
    return `<div class="pdf-page-watermark" aria-hidden="true"><div class="pdf-watermark-pattern">${marks}</div><b class="pdf-watermark-center">EZEE VISION CHAMPUA</b></div>`;
  }

  function updatePageIndicator() {
    if (!$("pdfCurrentPage")) return;
    $("pdfCurrentPage").textContent = String(pageNumber);
    $("pdfPrevPage").disabled = pageNumber <= 1;
    $("pdfNextPage").disabled = !pdfDocument || pageNumber >= pdfDocument.numPages;
  }

  async function renderCanvasPage(targetPage, canvas) {
    if (!pdfDocument || !canvas) return;
    const taskKey = `${targetPage}:${canvas.id || canvas.dataset.pageCanvas || "scroll"}`;
    if (scrollPageTasks.has(taskKey)) return scrollPageTasks.get(taskKey);
    const task = (async () => {
      const page = await pdfDocument.getPage(targetPage);
      const viewer = canvas.closest(".pdf-canvas-stage, .pdf-scroll-stage") || canvas.parentElement;
      const viewerWidth = viewer?.clientWidth || window.innerWidth;
      const maxWidth = Math.max(280, Math.min(1600, viewerWidth - 20));
      const unscaled = page.getViewport({ scale: 1 });
      const scale = Math.min(2.2, (maxWidth / unscaled.width) * zoomFactor);
      const viewport = page.getViewport({ scale });
      const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1.5), 2.5);
      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;
      const shell = canvas.parentElement;
      if (shell?.classList.contains("pdf-page-shell")) {
        shell.style.width = `${Math.floor(viewport.width)}px`;
        shell.style.height = `${Math.floor(viewport.height)}px`;
      }
      const context = canvas.getContext("2d", { alpha: false });
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      await page.render({ canvasContext: context, viewport }).promise;
      canvas.dataset.rendered = "true";
    })();
    scrollPageTasks.set(taskKey, task);
    try { await task; }
    finally { scrollPageTasks.delete(taskKey); }
  }

  async function renderPdfPage() {
    if (!pdfDocument || readerMode !== "slide") return;
    const canvas = $("pdfPageCanvas");
    await renderCanvasPage(pageNumber, canvas);
    updatePageIndicator();
  }

  function buildContinuousPages() {
    const stage = $("pdfScrollStage");
    if (!stage || !pdfDocument || stage.dataset.built === "true") return;
    stage.innerHTML = Array.from({ length: pdfDocument.numPages }, (_, index) => {
      const number = index + 1;
      return `<article class="pdf-page-shell pdf-scroll-page" data-page-shell="${number}" aria-label="PDF page ${number}">
        <canvas data-page-canvas="${number}" aria-label="PDF page ${number}"></canvas>${watermarkMarkup()}
      </article>`;
    }).join("");
    stage.dataset.built = "true";
  }

  async function renderContinuousPage(number) {
    const canvas = $("pdfScrollStage")?.querySelector(`[data-page-canvas="${number}"]`);
    if (!canvas || canvas.dataset.rendered === "true" || canvas.dataset.rendering === "true") return;
    canvas.dataset.rendering = "true";
    try { await renderCanvasPage(number, canvas); }
    catch (error) { setNotice(error.message || `Unable to render page ${number}.`, true); }
    finally { canvas.dataset.rendering = "false"; }
  }

  function observeContinuousPages() {
    const stage = $("pdfScrollStage");
    if (!stage || !pdfDocument) return;
    if (scrollPageObserver) scrollPageObserver.disconnect();
    if (!("IntersectionObserver" in window)) {
      for (let n = 1; n <= pdfDocument.numPages; n++) renderContinuousPage(n);
      return;
    }
    scrollPageObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const number = Number(entry.target.dataset.pageShell || 0);
        if (!number) return;
        if (entry.isIntersecting) renderContinuousPage(number);
        if (entry.intersectionRatio >= 0.35) {
          pageNumber = number;
          updatePageIndicator();
        }
      });
    }, { root: stage, rootMargin: "650px 0px", threshold: [0, 0.15, 0.35, 0.6] });
    stage.querySelectorAll(".pdf-scroll-page").forEach((node) => scrollPageObserver.observe(node));
  }

  function resetContinuousCanvases() {
    const stage = $("pdfScrollStage");
    if (!stage) return;
    stage.querySelectorAll("canvas[data-page-canvas]").forEach((canvas) => {
      canvas.dataset.rendered = "false";
      canvas.dataset.rendering = "false";
      canvas.width = 0;
      canvas.height = 0;
      canvas.style.width = "";
      canvas.style.height = "";
      if (canvas.parentElement) {
        canvas.parentElement.style.width = "";
        canvas.parentElement.style.height = "";
      }
    });
    scrollPageTasks.clear();
    observeContinuousPages();
  }

  function setReaderMode(mode) {
    readerMode = mode === "scroll" ? "scroll" : "slide";
    const slide = $("pdfModeSlide");
    const scroll = $("pdfModeScroll");
    const slideControls = $("pdfSlideControls");
    if (slide) { slide.classList.toggle("is-active", readerMode === "slide"); slide.setAttribute("aria-pressed", String(readerMode === "slide")); }
    if (scroll) { scroll.classList.toggle("is-active", readerMode === "scroll"); scroll.setAttribute("aria-pressed", String(readerMode === "scroll")); }
    if (slideControls) slideControls.hidden = readerMode !== "slide";
    $("pdfCanvasStage").hidden = readerMode !== "slide";
    $("pdfScrollStage").hidden = readerMode !== "scroll";
    if (readerMode === "scroll" && pdfDocument) {
      buildContinuousPages();
      observeContinuousPages();
      renderContinuousPage(pageNumber || 1);
    } else if (pdfDocument) {
      if (scrollPageObserver) scrollPageObserver.disconnect();
      renderPdfPage().catch((error) => setNotice(error.message || "Unable to render this page.", true));
    }
  }

  $("pdfModeSlide")?.addEventListener("click", () => setReaderMode("slide"));
  $("pdfModeScroll")?.addEventListener("click", () => setReaderMode("scroll"));
  $("pdfPrevPage")?.addEventListener("click", async () => { if (readerMode === "slide" && pageNumber > 1) { pageNumber--; await renderPdfPage(); } });
  $("pdfNextPage")?.addEventListener("click", async () => { if (readerMode === "slide" && pdfDocument && pageNumber < pdfDocument.numPages) { pageNumber++; await renderPdfPage(); } });
  $("pdfZoomIn")?.addEventListener("click", async () => {
    zoomFactor = Math.min(1.7, zoomFactor + 0.15);
    if (readerMode === "slide") await renderPdfPage(); else resetContinuousCanvases();
  });
  $("pdfZoomOut")?.addEventListener("click", async () => {
    zoomFactor = Math.max(.75, zoomFactor - 0.15);
    if (readerMode === "slide") await renderPdfPage(); else resetContinuousCanvases();
  });
  window.addEventListener("resize", () => {
    if (!pdfDocument) return;
    if (readerMode === "slide") renderPdfPage().catch(() => {});
    else resetContinuousCanvases();
  }, { passive: true });

  $("pdfDownloadButton")?.addEventListener("click", async () => {
    if (!currentUser) { openSignIn(); return; }
    if (!backendBase || !currentMaterial?.fileId || !String(config.pdfDownloadEndpoint || "").trim()) { setNotice("Secure student downloads are not enabled yet. Public in-site reading is available; the institute will enable sign-in downloads after the stamped download endpoint is deployed.", true); return; }
    const button = $("pdfDownloadButton"); button.disabled = true; button.textContent = "Preparing PDF…";
    try {
      const token = await currentUser.getIdToken(true);
      const downloadUrl = `${String(config.pdfDownloadEndpoint).trim().replace(/\/$/, "")}?fileId=${encodeURIComponent(currentMaterial.fileId)}`;
      const response = await fetch(downloadUrl, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      if (!response.ok) throw new Error(response.status === 401 ? "Your sign-in expired. Please sign in again." : "Watermarked PDF download failed. Please try again.");
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = objectUrl; a.download = `${(currentMaterial.chapter || currentMaterial.title || "ezee-vision-material").replace(/[^a-z0-9]+/gi, "-")}-watermarked.pdf`;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setNotice("Your secure watermarked PDF download has started.");
    } catch (error) { setNotice(error.message || "Download failed.", true); }
    finally { button.disabled = false; button.textContent = "↓ Download Watermarked PDF"; }
  });

  document.addEventListener("contextmenu", (event) => { if (document.body.dataset.portalPage === "pdf") event.preventDefault(); });
  document.addEventListener("keydown", (event) => {
    if (document.body.dataset.portalPage === "pdf" && (event.ctrlKey || event.metaKey) && ["p", "s"].includes(event.key.toLowerCase())) event.preventDefault();
  });

  if (page === "class") renderClassPage();
  else if (page === "subject") renderSubjectPage();
  else if (page === "materials") renderMaterialsPage();
  else if (page === "pdf") loadPdf();
})();
