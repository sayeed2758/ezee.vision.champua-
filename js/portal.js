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
    { id: "sst", name: "Social Science", short: "SST", icon: "🌍", note: "History · Geography · Civics", color: "sst" },
    { id: "science", name: "Science", short: "Science", icon: "⚛", note: "Concepts · Understanding · Practice", color: "science" },
    { id: "mathematics", name: "Mathematics", short: "Mathematics", icon: "∑", note: "Concepts · Formulae · Practice", color: "mathematics" }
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
  async function listDriveFolder(parentId) {
    if (!backendBase) throw new Error("Cloudflare PDF service URL is not configured.");
    if (!parentId) throw new Error("Google Drive folder ID is missing.");
    const endpoint = `${backendBase}/api/list?parentId=${encodeURIComponent(parentId)}`;
    const response = await fetch(endpoint, { method: "GET", credentials: "omit", cache: "no-store" });
    let payload;
    try { payload = await response.json(); }
    catch (_) { throw new Error(`Drive service returned an unreadable response (${response.status}).`); }
    if (!response.ok || payload?.success !== true) {
      throw new Error(payload?.error || `Drive service returned ${response.status}.`);
    }
    const files = Array.isArray(payload.files) ? payload.files : (Array.isArray(payload.items) ? payload.items : []);
    return files;
  }
  const getClass = () => Number(params.get("class"));
  const getSubject = () => subjectDefs.find((s) => s.id === normalSubject(params.get("subject")));
  const backLink = (href, label = "Back") => `<a class="portal-back-link" href="${href}"><span aria-hidden="true">←</span> ${label}</a>`;
  const titleBlock = (eyebrow, title, description) => `<div class="portal-heading"><span class="portal-eyebrow">${eyebrow}</span><h1>${title}</h1><p>${description}</p></div>`;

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
    document.title = `Class ${cls} Study Materials | EZEE VISION CHAMPUA`;
    $("portalBreadcrumb").innerHTML = `<a href="index.html">Home</a><i>›</i><a href="index.html#resources">Choose Class</a><i>›</i><b>Class ${cls}</b>`;
    $("portalContent").innerHTML = `${titleBlock("YOUR STUDY MATERIAL LIBRARY", `CLASS ${cls} <span>LEARNING HUB</span>`, "Choose a subject to explore the VISTAAR MIQ Series and chapter-wise study materials.")}
      <div class="portal-subject-grid">${subjectDefs.map((s, i) => `<a class="portal-subject-card subject-${s.color}" href="subject.html?class=${cls}&subject=${s.id}"><span class="portal-subject-number">0${i + 1}</span><span class="portal-subject-icon">${s.icon}</span><span class="portal-subject-copy"><b>${s.name}</b><small>${s.note}</small></span><span class="portal-card-arrow">↗</span></a>`).join("")}</div>
      <div class="portal-info-strip"><span>✦</span> FREE LEARNING ACCESS <i></i> CLASS ${cls} <i></i> VISTAAR MIQ SERIES</div>`;
  }

  function renderSubjectPage() {
    if (!validClasses.includes(cls) || !subject) { location.replace("index.html#resources"); return; }
    document.title = `${subject.name} Class ${cls} | EZEE VISION CHAMPUA`;
    $("portalBreadcrumb").innerHTML = `<a href="index.html">Home</a><i>›</i><a href="class.html?class=${cls}">Class ${cls}</a><i>›</i><b>${subject.name}</b>`;
    $("portalContent").innerHTML = `${backLink(`class.html?class=${cls}`, `Back to Class ${cls}`)}
      ${titleBlock(`CLASS ${cls} · ${subject.short.toUpperCase()}`, `${subject.name.toUpperCase()} <span>STUDY HUB</span>`, "Your subject-wise learning space for chapter-wise Most Important Questions.")}
      <section class="portal-series-card" aria-label="VISTAAR MIQ Series">
        <div class="portal-series-glow"></div><div class="portal-series-lockup"><span>EZEE VISION CHAMPUA PRESENTS</span><small>95% ACCURACY QUESTIONS</small><h2>VISTAAR <em>SERIES</em></h2><b>${subject.name.toUpperCase()}</b><p>CHAPTER-WISE · SUBJECT-WISE · EXAM FOCUSED</p></div>
        <a class="portal-primary-button" href="materials.html?class=${cls}&subject=${subject.id}">Explore VISTAAR MIQ Materials <span>↗</span></a>
      </section>
      <div class="portal-info-strip"><span>✦</span> CLASS ${cls} <i></i> ${subject.name.toUpperCase()} <i></i> MOST IMPORTANT QUESTIONS</div>`;
  }

  async function renderMaterialsPage() {
    if (!validClasses.includes(cls) || !subject) { location.replace("index.html#resources"); return; }
    document.title = `${subject.name} Class ${cls} VISTAAR MIQ Materials | EZEE VISION CHAMPUA`;
    $("portalBreadcrumb").innerHTML = `<a href="index.html">Home</a><i>›</i><a href="class.html?class=${cls}">Class ${cls}</a><i>›</i><a href="subject.html?class=${cls}&subject=${subject.id}">${subject.name}</a><i>›</i><b>VISTAAR MIQ</b>`;

    const shell = (cards) => `${backLink(`subject.html?class=${cls}&subject=${subject.id}`, `Back to ${subject.name}`)}
      ${titleBlock(`CLASS ${cls} · ${subject.name.toUpperCase()}`, `VISTAAR MIQ <span>MATERIALS</span>`, "Select a chapter PDF to open it inside the EZEE VISION CHAMPUA reader portal.")}
      <div class="portal-series-mini"><b>VISTAAR</b><span>95% ACCURACY QUESTIONS</span><small>EZEE VISION CHAMPUA</small></div>
      <div class="portal-material-list">${cards}</div>
      <p class="portal-reader-note">All available PDFs open inside this website. Original Google Drive links are not displayed to students.</p>`;

    $("portalContent").innerHTML = shell(`<div class="portal-coming-soon"><span class="portal-coming-icon">◌</span><small>CONNECTING TO THE PRIVATE LIBRARY</small><h2>Loading ${escapeHTML(subject.name)} materials…</h2><p>Fetching the latest PDFs from the EZEE VISION CHAMPUA Google Drive library.</p></div>`);

    try {
      if (!driveRootFolderId) throw new Error("Google Drive main folder ID is not configured in js/config.js.");

      // Locate Class N directly under the approved Drive root folder.
      const rootItems = await listDriveFolder(driveRootFolderId);
      const expectedClassName = normalFolderName(`Class ${cls}`);
      const classFolder = rootItems.find((item) => isDriveFolder(item) && normalFolderName(item.name) === expectedClassName);
      if (!classFolder) {
        $("portalContent").innerHTML = shell(`<div class="portal-coming-soon"><span class="portal-coming-icon">✦</span><small>VISTAAR MIQ SERIES</small><h2>Class ${cls} folder is not available yet</h2><p>The Class ${cls} folder was not found in the configured Google Drive library.</p><span class="coming-soon-pill">COMING SOON</span></div>`);
        return;
      }

      // Locate the chosen subject folder inside the selected class folder.
      const classItems = await listDriveFolder(classFolder.id);
      const subjectFolder = classItems.find((item) => isDriveFolder(item) && normalSubject(item.name) === subject.id);
      if (!subjectFolder) {
        $("portalContent").innerHTML = shell(`<div class="portal-coming-soon"><span class="portal-coming-icon">✦</span><small>VISTAAR MIQ SERIES</small><h2>${escapeHTML(subject.name)} materials are coming soon</h2><p>The ${escapeHTML(subject.name)} folder has not been added inside Class ${cls} yet.</p><span class="coming-soon-pill">COMING SOON</span></div>`);
        return;
      }

      // PDFs are read directly from the selected subject folder. Uploading a new PDF
      // to Drive makes it appear here automatically; no EV_RESOURCES entry is needed.
      const driveItems = await listDriveFolder(subjectFolder.id);
      const pdfs = driveItems.filter(isDrivePdf).sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), undefined, { numeric: true, sensitivity: "base" }));

      const cards = pdfs.length ? pdfs.map((file) => {
        const title = String(file.name || "Study Material").replace(/\.pdf$/i, "");
        const link = `pdf.html?fileId=${encodeURIComponent(file.id)}&class=${cls}&subject=${encodeURIComponent(subject.id)}&title=${encodeURIComponent(title)}`;
        return `<article class="portal-material-card is-available"><span class="portal-material-icon">▤</span><div class="portal-material-copy"><small>VISTAAR MIQ SERIES · CHAPTER-WISE PDF</small><h3>${escapeHTML(title)}</h3><p>${escapeHTML(formatFileSize(file.size))} · EZEE VISION CHAMPUA</p></div><a class="portal-material-action" href="${link}">READ ONLINE ↗</a></article>`;
      }).join("") : `<div class="portal-coming-soon"><span class="portal-coming-icon">✦</span><small>VISTAAR MIQ SERIES</small><h2>Chapter materials are coming soon</h2><p>Class ${cls} ${escapeHTML(subject.name)} chapter-wise PDFs will appear here as soon as they are uploaded to the subject folder in Google Drive.</p><span class="coming-soon-pill">COMING SOON</span></div>`;

      $("portalContent").innerHTML = shell(cards);
    } catch (error) {
      const message = error?.message || "Unable to connect to the Google Drive library.";
      $("portalContent").innerHTML = shell(`<div class="portal-coming-soon portal-api-error"><span class="portal-coming-icon">!</span><small>LIBRARY CONNECTION</small><h2>Unable to load materials</h2><p>${escapeHTML(message)}</p><button class="portal-primary-button" id="retryDriveMaterials" type="button">Try again ↻</button></div>`);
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
  const setNotice = (text, error = false) => {
    const node = $("pdfPortalNotice"); if (!node) return;
    node.textContent = text; node.classList.toggle("is-error", error);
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
    currentMaterial = {
      ...(staticMaterial || {}),
      id: staticMaterial?.id || idFromDrive,
      fileId: idFromDrive,
      className: `Class ${classNumber}`,
      subject: actualSubject.short,
      chapter: materialTitle,
      title: materialTitle,
      description: staticMaterial?.description || "Read this chapter-wise VISTAAR MIQ PDF inside the EZEE VISION CHAMPUA reader portal."
    };

    document.title = `${materialTitle} | EZEE VISION CHAMPUA`;
    $("portalBreadcrumb").innerHTML = `<a href="index.html">Home</a><i>›</i><a href="class.html?class=${encodeURIComponent(classNumber)}">Class ${escapeHTML(classNumber)}</a><i>›</i><a href="subject.html?class=${encodeURIComponent(classNumber)}&subject=${actualSubject.id}">${actualSubject.name}</a><i>›</i><a href="materials.html?class=${encodeURIComponent(classNumber)}&subject=${actualSubject.id}">VISTAAR MIQ</a><i>›</i><b>PDF Reader</b>`;
    $("pdfPortalMeta").textContent = `CLASS ${classNumber} · ${actualSubject.name.toUpperCase()} · VISTAAR MIQ SERIES`;
    const backToMaterials = $("pdfBackToMaterials");
    if (backToMaterials) backToMaterials.href = `materials.html?class=${encodeURIComponent(classNumber)}&subject=${actualSubject.id}`;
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
      await renderPdfPage();
      setNotice("Watermarked PDF ready. Use the page controls to read through the document.");
    } catch (error) {
      $("pdfCanvasStage").hidden = true;
      setNotice(error.message || "Unable to load this PDF. Please try again later.", true);
    }
  }

  async function renderPdfPage() {
    if (!pdfDocument) return;
    const page = await pdfDocument.getPage(pageNumber);
    const stage = $("pdfPageCanvas");
    const frameWidth = stage.parentElement?.parentElement?.clientWidth || window.innerWidth;
    const maxWidth = Math.max(260, Math.min(1000, frameWidth - 24));
    const unscaled = page.getViewport({ scale: 1 });
    const scale = Math.min(1.8, (maxWidth / unscaled.width) * zoomFactor);
    const viewport = page.getViewport({ scale });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    stage.width = Math.floor(viewport.width * dpr);
    stage.height = Math.floor(viewport.height * dpr);
    stage.style.width = `${Math.floor(viewport.width)}px`;
    stage.style.height = `${Math.floor(viewport.height)}px`;
    const context = stage.getContext("2d", { alpha: false });
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    await page.render({ canvasContext: context, viewport }).promise;
    $("pdfCurrentPage").textContent = String(pageNumber);
    $("pdfPrevPage").disabled = pageNumber <= 1;
    $("pdfNextPage").disabled = pageNumber >= pdfDocument.numPages;
  }
  $("pdfPrevPage")?.addEventListener("click", async () => { if (pageNumber > 1) { pageNumber--; await renderPdfPage(); } });
  $("pdfNextPage")?.addEventListener("click", async () => { if (pdfDocument && pageNumber < pdfDocument.numPages) { pageNumber++; await renderPdfPage(); } });
  $("pdfZoomIn")?.addEventListener("click", async () => { zoomFactor = Math.min(1.7, zoomFactor + 0.15); await renderPdfPage(); });
  $("pdfZoomOut")?.addEventListener("click", async () => { zoomFactor = Math.max(.75, zoomFactor - 0.15); await renderPdfPage(); });
  window.addEventListener("resize", () => { if (pdfDocument) renderPdfPage().catch(() => {}); }, { passive: true });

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
