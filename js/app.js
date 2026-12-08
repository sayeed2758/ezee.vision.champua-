(() => {
  "use strict";
  const config = window.EV_CONFIG || {};
  const resources = Array.isArray(window.EV_RESOURCES) ? window.EV_RESOURCES : [];
  const byId = (id) => document.getElementById(id);
  const flowContent = byId("flowContent");
  const flowBreadcrumb = byId("flowBreadcrumb");
  const flowBackButton = byId("flowBackButton");
  const classHub = byId("resources");
  const pdfReader = byId("pdfReaderPage");
  const pdfFrame = byId("pdfFrame");
  const pdfViewerLoading = byId("pdfViewerLoading");
  const pdfNotice = byId("pdfReaderNotice");
  const pdfWatermarkOverlay = byId("pdfWatermarkOverlay");
  const pdfLoginButton = byId("pdfLoginButton");
  const pdfDownloadButton = byId("pdfDownloadButton");
  const signInModal = byId("signInModal");
  const signInStatus = byId("signInStatus");
  let currentMaterial = null;
  let currentClassNum = "6";
  let currentSubjectId = "sst";
  let firebaseAuth = null;
  let firebaseReady = false;
  let currentUser = null;
  let activeHash = "";

  // Fixed two-row header; reserve its measured height below it.
  const siteHeader = document.querySelector(".site-header");
  const syncFixedHeaderSpace = () => {
    if (!siteHeader) return;
    const h = Math.ceil(siteHeader.getBoundingClientRect().height);
    if (h > 0) {
      document.documentElement.style.setProperty("--ev-header-height", `${h}px`);
      document.body.style.paddingTop = `${h}px`;
    }
  };
  syncFixedHeaderSpace();
  if (siteHeader && typeof ResizeObserver !== "undefined") new ResizeObserver(syncFixedHeaderSpace).observe(siteHeader);
  window.addEventListener("load", syncFixedHeaderSpace, { once: true });
  window.addEventListener("resize", syncFixedHeaderSpace, { passive: true });

  // Theme.
  const themeToggle = byId("themeToggle");
  let savedTheme = "light";
  try { savedTheme = localStorage.getItem("ev-theme") || "light"; } catch (_) {}
  if (savedTheme === "dark") document.body.classList.add("dark-theme");
  const updateThemeLabel = () => themeToggle?.setAttribute("aria-label", document.body.classList.contains("dark-theme") ? "Switch to light mode" : "Switch to dark mode");
  updateThemeLabel();
  themeToggle?.addEventListener("click", () => {
    document.body.classList.toggle("dark-theme");
    try { localStorage.setItem("ev-theme", document.body.classList.contains("dark-theme") ? "dark" : "light"); } catch (_) {}
    updateThemeLabel();
  });

  // Mobile menu.
  const menuToggle = byId("menuToggle");
  const mobileMenu = byId("mobileMenu");
  menuToggle?.addEventListener("click", () => {
    const opening = mobileMenu.hidden;
    mobileMenu.hidden = !opening;
    menuToggle.setAttribute("aria-expanded", String(opening));
  });
  mobileMenu?.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => {
    mobileMenu.hidden = true;
    menuToggle?.setAttribute("aria-expanded", "false");
  }));

  // Social and admission destinations.
  const secureURL = (value) => typeof value === "string" && /^https:\/\//i.test(value.trim());
  const message = encodeURIComponent(config.admissionMessage || "Assalamu alaikum, I want to know about EZEE VISION CHAMPUA.");
  const number = String(config.whatsappNumber || "").replace(/\D/g, "");
  const whatsappURL = secureURL(config.socialLinks?.whatsapp) ? config.socialLinks.whatsapp.trim() : (number.length >= 10 ? `https://wa.me/${number}?text=${message}` : "");
  const telegramURL = secureURL(config.socialLinks?.telegram) ? config.socialLinks.telegram.trim() : "";
  const wireSocial = (id, url, title) => {
    const el = byId(id); if (!el) return;
    el.href = url || "#contact";
    if (url) { el.target = "_blank"; el.rel = "noopener noreferrer"; el.classList.remove("is-unconfigured"); }
    else el.classList.add("is-unconfigured");
    el.title = title;
  };
  wireSocial("whatsappTop", whatsappURL, "WhatsApp support");
  wireSocial("telegramTop", telegramURL, "Telegram channel");
  const admission = byId("admissionLink");
  if (admission) { admission.href = whatsappURL || "#contact"; if (whatsappURL) { admission.target = "_blank"; admission.rel = "noopener noreferrer"; } }

  // Intro audio.
  const introButton = byId("introButton");
  const audioStatus = byId("audioStatus");
  if (introButton && typeof Audio !== "undefined") {
    const audio = new Audio(config.introAudio || "assets/audio/intro.mp3");
    audio.preload = "none";
    const setPlaying = (yes) => {
      introButton.classList.toggle("is-playing", yes);
      introButton.setAttribute("aria-pressed", String(yes));
      introButton.setAttribute("aria-label", yes ? "Pause introduction" : "Play introduction");
    };
    audio.addEventListener("playing", () => { setPlaying(true); if (audioStatus) audioStatus.textContent = "Playing the introduction."; });
    audio.addEventListener("pause", () => setPlaying(false));
    audio.addEventListener("ended", () => { setPlaying(false); if (audioStatus) audioStatus.textContent = "Thank you for listening."; });
    audio.addEventListener("error", () => { setPlaying(false); if (audioStatus) audioStatus.textContent = "Add intro.mp3 to assets/audio/ to activate playback."; });
    introButton.addEventListener("click", async () => {
      if (!audio.paused) { audio.pause(); return; }
      try { await audio.play(); } catch (_) { if (audioStatus) audioStatus.textContent = "Add your recording at assets/audio/intro.mp3."; }
    });
  }

  const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const slug = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const subjectDefs = [
    { id: "sst", name: "SST", full: "Social Science", icon: "🌍", note: "History · Geography · Civics" },
    { id: "science", name: "Science", full: "Science", icon: "⚛", note: "Concepts · Understanding · Practice" },
    { id: "mathematics", name: "Mathematics", full: "Mathematics", icon: "∑", note: "Concepts · Formulae · Practice" }
  ];
  const normalSubject = (s) => {
    const v = String(s || "").toLowerCase().trim();
    if (["sst", "social science", "social-science", "social_science"].includes(v)) return "sst";
    if (v === "science") return "science";
    if (["math", "maths", "mathematics"].includes(v)) return "mathematics";
    return slug(v);
  };
  const classList = [6, 7, 8, 9, 10];
  const findSubject = (id) => subjectDefs.find((s) => s.id === id) || subjectDefs[0];
  const go = (hash) => { if (location.hash === hash) renderRoute(); else location.hash = hash; };
  const scrollToElement = (el) => { if (!el) return; requestAnimationFrame(() => el.scrollIntoView({ behavior: "smooth", block: "start" })); };

  function setBreadcrumb(parts) {
    if (!flowBreadcrumb) return;
    flowBreadcrumb.innerHTML = parts.map((p, i) => `<span class="${i === parts.length - 1 ? "active" : ""}">${escapeHTML(p)}</span>${i < parts.length - 1 ? '<i aria-hidden="true">›</i>' : ""}`).join("");
  }
  function classCards() {
    setBreadcrumb(["Choose Class"]);
    flowBackButton.hidden = true;
    flowContent.innerHTML = `<div class="flow-intro"><span class="flow-step-number">01</span><div><h3>Select your class</h3><p>Choose from Class 6 to Class 10 to see the available learning material.</p></div></div>
      <div class="class-card-grid">${classList.map((n) => `<button class="class-choice-card" type="button" data-class="${n}"><span>CLASS</span><b>${n}</b><small>Explore materials <i>↗</i></small></button>`).join("")}</div>`;
    flowContent.querySelectorAll("[data-class]").forEach((btn) => btn.addEventListener("click", () => go(`#class/${btn.dataset.class}`)));
  }
  function subjectCards(classNum) {
    setBreadcrumb(["Choose Class", `Class ${classNum}`, "Choose Subject"]);
    flowBackButton.hidden = false;
    flowBackButton.onclick = () => go("#classes");
    flowContent.innerHTML = `<div class="flow-intro"><span class="flow-step-number">02</span><div><h3>Class ${classNum} — Choose your subject</h3><p>Choose a subject to open its VISTAAR MIQ Series.</p></div></div>
      <div class="subject-card-grid">${subjectDefs.map((s) => `<button class="subject-choice-card subject-${s.id}" type="button" data-subject="${s.id}"><span class="subject-choice-icon">${s.icon}</span><span class="subject-choice-copy"><b>${s.name}</b><small>${s.note}</small></span><span class="subject-choice-arrow">↗</span></button>`).join("")}</div>`;
    flowContent.querySelectorAll("[data-subject]").forEach((btn) => btn.addEventListener("click", () => go(`#series/${classNum}/${btn.dataset.subject}`)));
  }
  function seriesPage(classNum, subjectId) {
    const s = findSubject(subjectId);
    setBreadcrumb(["Choose Class", `Class ${classNum}`, s.name, "VISTAAR MIQ Series"]);
    flowBackButton.hidden = false;
    flowBackButton.onclick = () => go(`#class/${classNum}`);
    flowContent.innerHTML = `<div class="flow-intro"><span class="flow-step-number">03</span><div><h3>${s.name} — VISTAAR MIQ Series</h3><p>Most Important Questions, organised chapter-wise for focused revision.</p></div></div>
      <button class="series-feature-card" type="button" id="openSeriesMaterials">
        <span class="series-feature-top"><b>EZEE VISION CHAMPUA PRESENTS</b><i>VISTAAR SERIES</i></span>
        <span class="series-feature-main"><strong>95%</strong><span>ACCURACY<br><b>QUESTIONS</b></span></span>
        <span class="series-feature-subject">${escapeHTML(s.full.toUpperCase())}</span>
        <span class="series-feature-bottom">CHAPTER-WISE · SUBJECT-WISE · EXAM FOCUSED <span>OPEN SERIES ↗</span></span>
      </button>`;
    byId("openSeriesMaterials")?.addEventListener("click", () => go(`#materials/${classNum}/${subjectId}`));
  }
  function materialPage(classNum, subjectId) {
    const s = findSubject(subjectId);
    const items = resources.filter((r) => String(r.className || "").toLowerCase().replace(/\s+/g, "") === `class${classNum}` && normalSubject(r.subject) === subjectId && (r.series || "VISTAAR MIQ Series").toLowerCase().includes("vistaar"));
    setBreadcrumb(["Choose Class", `Class ${classNum}`, s.name, "VISTAAR MIQ Series", "Materials"]);
    flowBackButton.hidden = false;
    flowBackButton.onclick = () => go(`#series/${classNum}/${subjectId}`);
    const cards = items.length ? items.map((item) => {
      const available = item.status !== "coming-soon" && (item.fileId || item.file);
      return `<article class="material-item-card ${available ? "is-available" : "is-coming-soon"}">
        <span class="material-item-icon">${available ? "▤" : "◷"}</span>
        <div class="material-item-copy"><span class="material-type-label">VISTAAR MIQ · ${escapeHTML(item.type || "MOST IMPORTANT QUESTIONS")}</span><h4>${escapeHTML(item.chapter || item.title || "Chapter material")}</h4><p>${escapeHTML(item.description || "Chapter-wise question bank and answers.")}</p></div>
        ${available ? `<button class="material-open-button" type="button" data-material="${escapeHTML(item.id)}">Open PDF ↗</button>` : `<span class="coming-soon-pill">COMING SOON</span>`}
      </article>`;
    }).join("") : `<div class="coming-soon-panel"><span class="coming-soon-icon">✦</span><span class="coming-soon-pill">COMING SOON</span><h3>${s.name} materials are being prepared</h3><p>Chapter-wise VISTAAR MIQ PDFs for Class ${classNum} will appear on this page as soon as they are uploaded.</p><small>NO EXTERNAL REDIRECT · MATERIALS OPEN INSIDE THIS WEBSITE</small></div>`;
    flowContent.innerHTML = `<div class="flow-intro"><span class="flow-step-number">04</span><div><h3>Class ${classNum} · ${s.name} Materials</h3><p>VISTAAR MIQ Series — select a chapter to read it inside this website.</p></div></div><div class="material-list">${cards}</div>`;
    flowContent.querySelectorAll("[data-material]").forEach((btn) => btn.addEventListener("click", () => {
      const item = items.find((r) => String(r.id) === btn.dataset.material);
      if (item) openViewer(item, classNum, s);
    }));
  }
  function getDriveId(item) {
    if (item.fileId) return String(item.fileId).trim();
    const file = String(item.file || "");
    const match = file.match(/\/file\/d\/([\w-]+)/) || file.match(/[?&]id=([\w-]+)/);
    return match ? match[1] : "";
  }
  function backendURL(path, fileId) {
    const base = String(config.pdfBackendUrl || "").trim().replace(/\/$/, "");
    return base && fileId ? `${base}/${path}?fileId=${encodeURIComponent(fileId)}` : "";
  }
  function viewerURL(item) {
    const fileId = getDriveId(item);
    const backend = backendURL("view", fileId);
    if (backend) return backend;
    // Private Drive file IDs are never sent directly to Google from the student browser.
    // A configured Worker must fetch the private file and return a page-stamped PDF.
    const file = String(item.file || "").trim();
    if (/^https:\/\//i.test(file)) {
      if (fileId) return `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/preview`;
      return file;
    }
    if (item.fileId) return "";
    return file && !/^(javascript:|data:|vbscript:|\/\/)/i.test(file) ? file : "";
  }
  function buildWatermarks() {
    if (!pdfWatermarkOverlay) return;
    pdfWatermarkOverlay.innerHTML = Array.from({length: 18}, (_, i) => `<span style="--wm-index:${i}">EZEE VISION CHAMPUA</span>`).join("");
  }
  function showPDFNotice(text, isError = false) {
    if (!pdfNotice) return;
    pdfNotice.textContent = text;
    pdfNotice.classList.toggle("is-error", isError);
  }
  function openViewer(item, classNum, subject) {
    currentMaterial = item;
    currentClassNum = String(classNum);
    currentSubjectId = subject.id;
    if (classHub) classHub.hidden = true;
    document.querySelectorAll("main > section").forEach((section) => { if (section !== pdfReader) section.hidden = true; });
    pdfReader.hidden = false;
    document.body.classList.add("pdf-reader-open");
    const title = item.chapter || item.title || "Study Material";
    byId("pdfReaderTitle").textContent = title;
    byId("pdfReaderMeta").textContent = `CLASS ${classNum} · ${subject.name} · VISTAAR MIQ SERIES`;
    byId("pdfReaderDescription").textContent = item.description || "Read this chapter-wise material inside the EZEE VISION CHAMPUA website.";
    const src = viewerURL(item);
    pdfFrame.src = src || "about:blank";
    pdfViewerLoading.hidden = false;
    showPDFNotice(config.pdfBackendUrl ? "Configured PDF backend selected. Confirm its /health endpoint and Drive access before publishing materials." : (src ? "Temporary embedded preview: this browser overlay is not a permanent page watermark. Connect the private PDF backend before publishing student materials." : "Private Drive PDF access is waiting for the secure Worker setup. Add the Worker URL in js/config.js to activate the in-site stamped viewer."));
    buildWatermarks();
    if (pdfWatermarkOverlay) pdfWatermarkOverlay.hidden = Boolean(String(config.pdfBackendUrl || "").trim());
    refreshDownloadState();
    const targetHash = `#viewer/${encodeURIComponent(item.id)}`;
    if (location.hash !== targetHash) location.hash = targetHash;
    scrollToElement(pdfReader);
    pdfFrame.onload = () => { pdfViewerLoading.hidden = true; };
    if (!src) { pdfViewerLoading.hidden = true; showPDFNotice(item.fileId ? "Private PDF is not available until the secure PDF Worker is configured." : "This material has no PDF file connected yet.", true); }
  }
  function closeViewer() {
    if (pdfFrame) pdfFrame.src = "about:blank";
    document.body.classList.remove("pdf-reader-open");
    document.querySelectorAll("main > section").forEach((section) => { section.hidden = false; });
    if (pdfReader) pdfReader.hidden = true;
    if (classHub) classHub.hidden = false;
    currentMaterial = null;
  }
  byId("pdfBackButton")?.addEventListener("click", () => {
    closeViewer();
    go(`#materials/${currentClassNum}/${currentSubjectId}`);
  });
  pdfFrame?.addEventListener("load", () => { if (pdfViewerLoading) pdfViewerLoading.hidden = true; });

  // Firebase is optional until the owner configures its Web App settings.
  function firebaseConfigured() {
    const f = config.firebase || {};
    return Boolean(f.enabled && f.apiKey && f.authDomain && f.projectId && f.appId);
  }
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src; script.onload = resolve; script.onerror = reject; document.head.appendChild(script);
    });
  }
  async function initFirebase() {
    if (!firebaseConfigured()) return false;
    try {
      if (!window.firebase) await loadScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
      if (!window.firebase?.auth) await loadScript("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js");
      if (!window.firebase.apps.length) window.firebase.initializeApp(config.firebase);
      firebaseAuth = window.firebase.auth();
      firebaseAuth.onAuthStateChanged((user) => { currentUser = user || null; refreshDownloadState(); });
      firebaseReady = true;
      return true;
    } catch (_) { showPDFNotice("Unable to load secure sign-in. Check your internet connection and Firebase setup.", true); return false; }
  }
  function refreshDownloadState() {
    if (!pdfLoginButton || !pdfDownloadButton) return;
    const signedIn = Boolean(currentUser);
    pdfLoginButton.hidden = signedIn;
    pdfDownloadButton.hidden = !signedIn;
    const userState = byId("pdfUserState");
    if (userState) userState.textContent = signedIn ? "Signed in · Download access" : "Guest access · View only";
    if (signedIn && !config.pdfBackendUrl) {
      pdfDownloadButton.disabled = true;
      pdfDownloadButton.title = "Connect the secure PDF delivery Worker to enable downloads.";
    } else {
      pdfDownloadButton.disabled = false;
      pdfDownloadButton.title = "Download a stamped copy for personal study.";
    }
  }
  function openSignIn() {
    signInModal.hidden = false;
    document.body.classList.add("modal-open");
    if (!firebaseConfigured()) {
      signInStatus.textContent = "Sign-in is not connected yet. Configure Firebase in js/config.js and deploy the secure PDF Worker before enabling student downloads.";
      byId("studentSignInSubmit").disabled = true;
      byId("studentMobile").disabled = true;
      byId("studentPassword").disabled = true;
    } else {
      byId("studentSignInSubmit").disabled = false;
      byId("studentMobile").disabled = false;
      byId("studentPassword").disabled = false;
      signInStatus.textContent = "Enter your registered mobile number and password.";
      initFirebase();
    }
  }
  function closeSignIn() { signInModal.hidden = true; document.body.classList.remove("modal-open"); }
  document.querySelectorAll("[data-close-signin]").forEach((el) => el.addEventListener("click", closeSignIn));
  pdfLoginButton?.addEventListener("click", openSignIn);
  byId("studentSignInForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!firebaseReady && !(await initFirebase())) { signInStatus.textContent = "Firebase setup is incomplete. Downloads remain locked."; return; }
    const enteredDigits = String(byId("studentMobile").value || "").replace(/\D/g, "");
    const countryCode = String(config.firebase.countryCode || "91").replace(/\D/g, "");
    const mobile = enteredDigits.length === 10 ? `${countryCode}${enteredDigits}` : enteredDigits;
    const password = String(byId("studentPassword").value || "");
    if (mobile.length < 10 || !password) { signInStatus.textContent = "Enter a valid mobile number and password."; return; }
    const domain = String(config.firebase.loginDomain || "students.ezeevision.local").replace(/^@/, "");
    const internalEmail = `${mobile}@${domain}`;
    const submit = byId("studentSignInSubmit"); submit.disabled = true; submit.textContent = "Signing in…";
    try {
      const credential = await firebaseAuth.signInWithEmailAndPassword(internalEmail, password);
      currentUser = credential.user;
      signInStatus.textContent = "Sign in successful.";
      closeSignIn(); refreshDownloadState();
    } catch (error) {
      signInStatus.textContent = error?.code === "auth/wrong-password" || error?.code === "auth/invalid-credential" ? "Mobile number or password is incorrect." : "Sign in failed. Check your details or contact the institute.";
    } finally { submit.disabled = false; submit.textContent = "Sign in securely"; }
  });
  pdfDownloadButton?.addEventListener("click", async () => {
    if (!currentUser) { openSignIn(); return; }
    if (!config.pdfBackendUrl || !currentMaterial) { showPDFNotice("Secure PDF backend is not configured yet. Download stays locked until it is deployed.", true); return; }
    const id = getDriveId(currentMaterial);
    if (!id) { showPDFNotice("The Google Drive file ID is missing from this material record.", true); return; }
    pdfDownloadButton.disabled = true; pdfDownloadButton.textContent = "Preparing PDF…";
    try {
      const token = await currentUser.getIdToken(true);
      const endpoint = backendURL("download", id);
      const response = await fetch(endpoint, { headers: { Authorization: `Bearer ${token}` } });
      if (!response.ok) throw new Error(response.status === 401 ? "Your sign-in expired. Please sign in again." : "Watermarked PDF download failed. Please try again later.");
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl; a.download = `${slug(currentMaterial.chapter || currentMaterial.title || "ezee-vision-material")}-watermarked.pdf`;
      document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(objectUrl);
      showPDFNotice("Your watermarked PDF download has started.");
    } catch (error) { showPDFNotice(error.message || "Download could not be completed.", true); }
    finally { pdfDownloadButton.disabled = false; pdfDownloadButton.textContent = "↓ Download Watermarked PDF"; }
  });

  function renderRoute() {
    const raw = location.hash.replace(/^#/, "");
    const parts = raw.split("/");
    if (raw.startsWith("viewer/")) {
      if (pdfReader && !pdfReader.hidden) return;
      const id = decodeURIComponent(parts.slice(1).join("/"));
      const item = resources.find((r) => String(r.id) === id);
      if (item) {
        const m = String(item.className || "").match(/(\d+)/);
        const classNum = m ? m[1] : "6";
        const subject = findSubject(normalSubject(item.subject));
        openViewer(item, classNum, subject);
      } else {
        classCards();
        if (pdfReader) pdfReader.hidden = true;
      }
      return;
    }
    if (pdfReader && !pdfReader.hidden) closeViewer();
    if (raw === "about" || raw === "contact") return;
    if (raw === "top") { classCards(); return; }
    if (!raw || raw === "resources" || raw === "classes") {
      classCards();
    } else if (parts[0] === "class" && classList.includes(Number(parts[1]))) {
      subjectCards(Number(parts[1]));
    } else if (parts[0] === "series" && classList.includes(Number(parts[1])) && subjectDefs.some((s) => s.id === parts[2])) {
      seriesPage(Number(parts[1]), parts[2]);
    } else if (parts[0] === "materials" && classList.includes(Number(parts[1])) && subjectDefs.some((s) => s.id === parts[2])) {
      materialPage(Number(parts[1]), parts[2]);
    } else {
      classCards();
    }
    activeHash = raw;
    if (classHub && raw) scrollToElement(classHub);
  }
  window.addEventListener("hashchange", renderRoute);
  renderRoute();

  // Footer year + back to top.
  const year = byId("currentYear"); if (year) year.textContent = String(new Date().getFullYear());
  const backToTop = byId("backToTop");
  const updateTop = () => backToTop?.classList.toggle("visible", window.scrollY > 500);
  window.addEventListener("scroll", updateTop, { passive: true }); updateTop();
  backToTop?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
})();
