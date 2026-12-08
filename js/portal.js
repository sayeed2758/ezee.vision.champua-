(() => {
  "use strict";
  const config = window.EV_CONFIG || {};
  const resources = Array.isArray(window.EV_RESOURCES) ? window.EV_RESOURCES : [];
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

  function renderMaterialsPage() {
    if (!validClasses.includes(cls) || !subject) { location.replace("index.html#resources"); return; }
    document.title = `${subject.name} Class ${cls} VISTAAR MIQ Materials | EZEE VISION CHAMPUA`;
    $("portalBreadcrumb").innerHTML = `<a href="index.html">Home</a><i>›</i><a href="class.html?class=${cls}">Class ${cls}</a><i>›</i><a href="subject.html?class=${cls}&subject=${subject.id}">${subject.name}</a><i>›</i><b>VISTAAR MIQ</b>`;
    const items = resources.filter((r) => {
      const matchClass = String(r.className || "").toLowerCase().replace(/\s+/g, "") === `class${cls}`;
      const matchSubject = normalSubject(r.subject) === subject.id;
      const matchSeries = String(r.series || "VISTAAR MIQ Series").toLowerCase().includes("vistaar");
      return matchClass && matchSubject && matchSeries;
    });
    const cards = items.length ? items.map((item) => {
      const available = item.status !== "coming-soon" && Boolean(item.fileId);
      const label = available ? "READ ONLINE" : "COMING SOON";
      return `<article class="portal-material-card ${available ? "is-available" : "is-coming-soon"}"><span class="portal-material-icon">${available ? "▤" : "◷"}</span><div class="portal-material-copy"><small>VISTAAR MIQ SERIES · MOST IMPORTANT QUESTIONS</small><h3>${escapeHTML(item.chapter || item.title || "Chapter material")}</h3><p>${escapeHTML(item.description || "Chapter-wise important questions and answers.")}</p></div>${available ? `<a class="portal-material-action" href="pdf.html?id=${encodeURIComponent(item.id)}">${label} ↗</a>` : `<span class="coming-soon-pill">${label}</span>`}</article>`;
    }).join("") : `<div class="portal-coming-soon"><span class="portal-coming-icon">✦</span><small>VISTAAR MIQ SERIES</small><h2>Chapter materials are coming soon</h2><p>Class ${cls} ${subject.name} chapter-wise PDFs will appear here as soon as they are added to the library.</p><span class="coming-soon-pill">COMING SOON</span></div>`;
    $("portalContent").innerHTML = `${backLink(`subject.html?class=${cls}&subject=${subject.id}`, `Back to ${subject.name}`)}
      ${titleBlock(`CLASS ${cls} · ${subject.name.toUpperCase()}`, `VISTAAR MIQ <span>MATERIALS</span>`, "Select a chapter to open its PDF in the EZEE VISION CHAMPUA reader portal.")}
      <div class="portal-series-mini"><b>VISTAAR</b><span>95% ACCURACY QUESTIONS</span><small>EZEE VISION CHAMPUA</small></div>
      <div class="portal-material-list">${cards}</div>
      <p class="portal-reader-note">All available PDFs open inside this website. Original Drive links are not displayed to students.</p>`;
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
  const backendBase = String(config.pdfBackendUrl || "").trim().replace(/\/$/, "");
  const backendURL = (route, fileId) => backendBase && fileId ? `${backendBase}/${route}?fileId=${encodeURIComponent(fileId)}` : "";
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
    download.disabled = !backendBase || !currentMaterial;
    if (state) state.textContent = currentUser ? "Signed in · Download access" : "Public reading · Guest access";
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
      currentUser = result.user; closeSignIn(); refreshPdfActions(); setNotice("Signed in. Your watermarked download is now available.");
    } catch (error) {
      $("signInStatus").textContent = error?.code === "auth/wrong-password" || error?.code === "auth/invalid-credential" ? "Mobile number or password is incorrect." : "Sign-in failed. Please check your details.";
    } finally { button.disabled = false; button.textContent = "Sign in securely"; }
  });

  async function loadPdf() {
    const id = params.get("id");
    currentMaterial = resources.find((r) => String(r.id) === String(id));
    if (!currentMaterial || currentMaterial.status === "coming-soon") {
      $("pdfPortalHeading").textContent = "Material not available";
      setNotice("This material is not available yet. Please return to the chapter list.", true);
      $("pdfCanvasStage").hidden = true;
      refreshPdfActions();
      return;
    }
    const classMatch = String(currentMaterial.className || "").match(/(\d+)/);
    const classNumber = classMatch ? classMatch[1] : String(cls || "6");
    const actualSubject = subjectDefs.find((s) => s.id === normalSubject(currentMaterial.subject)) || subjectDefs[0];
    document.title = `${currentMaterial.chapter || currentMaterial.title || "Study Material"} | EZEE VISION CHAMPUA`;
    $("portalBreadcrumb").innerHTML = `<a href="index.html">Home</a><i>›</i><a href="class.html?class=${classNumber}">Class ${classNumber}</a><i>›</i><a href="subject.html?class=${classNumber}&subject=${actualSubject.id}">${actualSubject.name}</a><i>›</i><a href="materials.html?class=${classNumber}&subject=${actualSubject.id}">VISTAAR MIQ</a><i>›</i><b>PDF Reader</b>`;
    $("pdfPortalMeta").textContent = `CLASS ${classNumber} · ${actualSubject.name.toUpperCase()} · VISTAAR MIQ SERIES`;
    const backToMaterials = $("pdfBackToMaterials");
    if (backToMaterials) backToMaterials.href = `materials.html?class=${classNumber}&subject=${actualSubject.id}`;
    $("pdfPortalHeading").textContent = currentMaterial.chapter || currentMaterial.title || "Study Material";
    $("pdfPortalDescription").textContent = currentMaterial.description || "Read your chapter-wise study material inside the EZEE VISION CHAMPUA portal.";
    refreshPdfActions();
    if (!backendBase) {
      $("pdfCanvasStage").hidden = true;
      setNotice("The secure PDF delivery service is not connected yet. Add the Cloudflare Worker URL in js/config.js; private Drive links will never be opened directly in the student browser.", true);
      return;
    }
    const idFromDrive = String(currentMaterial.fileId || "").trim();
    if (!idFromDrive) {
      $("pdfCanvasStage").hidden = true;
      setNotice("This material is listed, but its private Google Drive file ID has not been added yet.", true);
      return;
    }
    try {
      setNotice("Preparing your watermarked study material…");
      const response = await fetch(backendURL("view", idFromDrive), { credentials: "omit", cache: "no-store" });
      if (!response.ok) throw new Error(response.status === 404 ? "The PDF was not found in the approved private Drive library." : `PDF service returned ${response.status}. Check Worker setup and Drive access.`);
      const contentType = response.headers.get("Content-Type") || "";
      if (!contentType.includes("application/pdf")) throw new Error("The PDF service did not return a PDF file.");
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
    if (!backendBase || !currentMaterial?.fileId) { setNotice("Download is not configured. Ask the institute administrator to complete the secure PDF backend setup.", true); return; }
    const button = $("pdfDownloadButton"); button.disabled = true; button.textContent = "Preparing PDF…";
    try {
      const token = await currentUser.getIdToken(true);
      const response = await fetch(backendURL("download", currentMaterial.fileId), { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      if (!response.ok) throw new Error(response.status === 401 ? "Your sign-in expired. Please sign in again." : "Watermarked PDF download failed. Please try again.");
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = objectUrl; a.download = `${(currentMaterial.chapter || currentMaterial.title || "ezee-vision-material").replace(/[^a-z0-9]+/gi, "-")}-watermarked.pdf`;
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      setNotice("Your permanently watermarked PDF download has started.");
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
