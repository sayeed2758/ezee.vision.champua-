(() => {
  "use strict";

  const config = window.EV_CONFIG || {};
  const portalPage = document.body.dataset.portalPage || "home";
  const pageKey = ["home", "class", "subject", "materials", "pdf"].includes(portalPage) ? portalPage : "home";
  const doneKey = `ev-student-guide-v1:${pageKey}:done`;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const safeStore = {
    get(key) { try { return localStorage.getItem(key); } catch (_) { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch (_) {} }
  };

  const firebase = config.firebase || {};
  const firebaseReady = Boolean(firebase.enabled && firebase.apiKey && firebase.authDomain && firebase.projectId && firebase.appId);
  const downloadReady = Boolean(String(config.pdfDownloadEndpoint || "").trim());
  const studentLoginHelp = !firebaseReady
    ? "PDF ko website ke andar free padhna abhi possible hai. Download ke liye Student Login use hoga: institute se mila 10-digit registered mobile number aur password daalna hota hai. Abhi Firebase login setup pending hai, isliye sign-in/download activate nahi hua hai."
    : (!downloadReady
      ? "Student Login mein institute se mila registered mobile number aur password daalein. Firebase configured hai, lekin secure stamped-download URL abhi set nahi hai; isliye pehle website ke andar PDF padh sakte hain."
      : "Student Login mein institute se mila registered mobile number aur password daalein. Successful login ke baad Download Watermarked PDF button dikhega.");

  const tours = {
    home: [
      { selector: "#heroTitle", title: "Welcome! 👋", text: "Assalamu alaikum! Ye EZEE VISION CHAMPUA ka home page hai. Yahan se aap study library tak pahunch sakte hain. Chaliye resources dekhte hain." },
      { selector: ".hero-buttons .button-secondary", title: "Resources ka shortcut", text: "Is button par tap karne se seedha Study Material Library tak pahunch jaoge. Neeche class selection bhi diya gaya hai." },
      { selector: "#classHubTitle", title: "Study Material Library", text: "Yahi aapka main Resources section hai. Yahan se apni class select karke VISTAAR books khol sakte ho." },
      { selector: ".class-card-grid", title: "Apni Class choose karein", text: "Class 6 se 10 tak apna class card select karein. Agle page par Mathematics, Science aur Social Science ke books milenge." }
    ],
    class: [
      { selector: "#portalContent .portal-book-grid", title: "Aapki subject books", text: "Yahan aapki selected class ke teen subject books hain: Mathematics, Science aur Social Science." },
      { selector: "#portalContent .portal-book-access", title: "Access button", text: "Chapter-wise PDFs kholne ke liye Access par tap karein. Wahan VISTAAR MIQ aur Short Notes ke options milenge." },
      { selector: "#portalContent .portal-book-details", title: "Details button", text: "Details par tap karne se book ka content aur uski jaankari dekh sakte hain." },
      { selector: "#portalContent .portal-back-link", title: "Back button", text: "Pichhle class selection page par lautne ke liye Back button use karein." }
    ],
    subject: [
      { selector: "#portalContent .portal-detail-access", title: "Study materials kholein", text: "Is button se chapter list par jayenge. Wahan VISTAAR MIQ aur Short Notes alag-alag milenge." },
      { selector: "#portalContent .portal-back-link", title: "Wapas jaane ka tareeqa", text: "Is Back button se apni class ke teen subject books par wapas aa sakte hain." }
    ],
    materials: [
      { selector: ".portal-resource-tabs", title: "Do alag study sections", text: "VISTAAR MIQ mein important questions hain. SHORT NOTES tab mein quick revision notes milenge. Dono tabs alag hain." },
      { selector: "#chapterSearchInput", title: "Chapter search karein", text: "Chapter ka naam ya uske kuch words yahan type karein. List turant filter ho jayegi. Search clear karne ke liye ✕ dabayein." },
      { selector: "#portalMaterialList .portal-material-action", title: "PDF padhna shuru karein", text: "Apna chapter milne par READ ONLINE dabayein. PDF isi website ke reader mein khulegi." },
      { selector: "#shortNotesResourceTab", title: "Short Notes kaise milenge?", text: "SHORT NOTES tab mein wahi PDFs dikhenge jo institute ne aapki class aur subject ke Google Drive ke 'Short Notes' folder mein upload ki hain." }
    ],
    pdf: [
      { selector: "#pdfModeSlide", title: "Page Slide mode", text: "Page Slide mein PDF ek-ek page karke padhein. Prev aur Next buttons se pichhla ya agla page khol sakte hain." },
      { selector: "#pdfModeScroll", title: "Page Scroll mode", text: "Lambi reading ke liye Page Scroll select karein. Ismein pages ek ke neeche ek aate hain; neeche scroll karke padhte jaiye." },
      { selector: "#pdfSlideControls", title: "Next / Previous page", text: "Page Slide mode mein Prev se pichhla page aur Next se agla page khulta hai. Beech mein current page number dikhta hai." },
      { selector: ".pdf-zoom-controls", title: "PDF Zoom controls", text: "+ dabakar page bada karein; − dabakar chhota karein. Mobile par zaroorat ke hisaab se zoom adjust karein." },
      { selector: "#pdfLoginButton", fallback: "#pdfUserState", title: "Student Login & Download", text: studentLoginHelp },
      { selector: "#pdfBackToMaterials", title: "Chapter list par wapas", text: "Reading complete hone par Back dabayein. Aap wapas usi MIQ ya Short Notes list mein aa jayenge." }
    ]
  };

  const steps = tours[pageKey] || tours.home;
  const launcher = document.createElement("button");
  launcher.type = "button";
  launcher.className = "ev-guide-launcher";
  launcher.id = "evStudentGuideLauncher";
  launcher.setAttribute("aria-label", "Learning Guide dobara kholein");
  launcher.innerHTML = '<span class="ev-guide-launcher-icon" aria-hidden="true">?</span><span>Guide</span>';

  const panel = document.createElement("aside");
  panel.className = "ev-guide-panel";
  panel.id = "evStudentGuidePanel";
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "EZEE VISION CHAMPUA Learning Guide");
  panel.innerHTML = `
    <div class="ev-guide-head" data-ev-guide-drag>
      <span class="ev-guide-avatar" aria-hidden="true">EV</span>
      <span class="ev-guide-head-copy"><b>Learning Guide</b><small id="evGuideProgress">STEP 1 / ${steps.length}</small></span>
      <span class="ev-guide-drag-hint" aria-hidden="true">⠿</span>
      <button class="ev-guide-close" id="evGuideClose" type="button" aria-label="Guide band karein">×</button>
    </div>
    <div class="ev-guide-body">
      <span class="ev-guide-point" id="evGuidePoint">👆 YAHAAN DEKHEIN</span>
      <h3 id="evGuideTitle">Welcome!</h3>
      <p id="evGuideText">Chaliye website samajhte hain.</p>
    </div>
    <div class="ev-guide-footer">
      <button class="ev-guide-prev" id="evGuidePrev" type="button">← Pichla</button>
      <button class="ev-guide-skip" id="evGuideSkip" type="button">Skip Guide</button>
      <button class="ev-guide-next" id="evGuideNext" type="button">Agla →</button>
    </div>`;

  document.body.append(launcher, panel);

  let currentIndex = 0;
  let activeTarget = null;
  let userMovedPanel = false;
  let dragState = null;
  let closeTimer = null;
  let completedView = false;

  function clearHighlight() {
    if (activeTarget) activeTarget.classList.remove("ev-guide-highlight");
    activeTarget = null;
  }

  function findTarget(step) {
    const selectors = [step.selector, step.fallback].filter(Boolean);
    for (const selector of selectors) {
      const element = $(selector);
      if (!element) continue;
      const style = window.getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      if (element.hidden || style.display === "none" || style.visibility === "hidden" || rect.width < 2 || rect.height < 2) continue;
      return element;
    }
    return null;
  }

  function placePanel(target) {
    if (userMovedPanel) return;
    panel.style.visibility = "hidden";
    panel.style.left = "12px";
    panel.style.top = "12px";
    panel.style.right = "auto";
    panel.style.bottom = "auto";
    const panelRect = panel.getBoundingClientRect();
    const panelWidth = panelRect.width || Math.min(340, window.innerWidth - 24);
    const panelHeight = panelRect.height || 230;
    let left = Math.max(12, Math.min(window.innerWidth - panelWidth - 12, (window.innerWidth - panelWidth) / 2));
    let top = window.innerHeight - panelHeight - 88;
    if (target) {
      const rect = target.getBoundingClientRect();
      left = Math.max(12, Math.min(window.innerWidth - panelWidth - 12, rect.left + rect.width / 2 - panelWidth / 2));
      const roomAbove = rect.top - 14;
      const roomBelow = window.innerHeight - rect.bottom - 14;
      if (roomBelow >= panelHeight + 12) top = rect.bottom + 12;
      else if (roomAbove >= panelHeight + 12) top = rect.top - panelHeight - 12;
      else top = roomBelow > roomAbove ? rect.bottom + 8 : rect.top - panelHeight - 8;
    }
    top = Math.max(8, Math.min(window.innerHeight - panelHeight - 8, top));
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
    panel.style.visibility = "visible";
  }

  function updatePanel(step) {
    const target = findTarget(step);
    clearHighlight();
    if (target) {
      activeTarget = target;
      target.classList.add("ev-guide-highlight");
      target.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
    }
    const indexLabel = `STEP ${currentIndex + 1} / ${steps.length}`;
    $("#evGuideProgress", panel).textContent = indexLabel;
    $("#evGuideTitle", panel).textContent = step.title;
    $("#evGuideText", panel).textContent = step.text;
    $("#evGuidePoint", panel).textContent = target ? "👆 IS BUTTON / SECTION KO DEKHEIN" : "ℹ️ QUICK GUIDE";
    $("#evGuidePrev", panel).disabled = currentIndex === 0;
    $("#evGuideNext", panel).textContent = currentIndex === steps.length - 1 ? "Finish ✓" : "Agla →";
    window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(() => placePanel(target), target ? 420 : 20);
  }

  function finishGuide(markDone = true) {
    clearHighlight();
    panel.hidden = true;
    launcher.hidden = false;
    if (markDone) safeStore.set(doneKey, "yes");
    userMovedPanel = false;
    panel.style.visibility = "";
  }

  function startGuide() {
    if (!steps.length) return;
    currentIndex = 0;
    completedView = false;
    $("#evGuidePrev", panel).hidden = false;
    $("#evGuideSkip", panel).hidden = false;
    $("#evGuideNext", panel).onclick = null;
    userMovedPanel = false;
    launcher.hidden = true;
    panel.hidden = false;
    updatePanel(steps[currentIndex]);
  }

  $("#evGuidePrev", panel).addEventListener("click", () => {
    if (currentIndex <= 0) return;
    currentIndex -= 1;
    updatePanel(steps[currentIndex]);
  });
  $("#evGuideNext", panel).addEventListener("click", () => {
    if (completedView) {
      $("#evGuideNext", panel).onclick = null;
      finishGuide(true);
      return;
    }
    if (currentIndex >= steps.length - 1) {
      completedView = true;
      $("#evGuideTitle", panel).textContent = "Guide complete! 🎉";
      $("#evGuideText", panel).textContent = "Ab aap website aasani se use kar sakte hain. Zaroorat pade toh floating Guide button se ye tour dobara khol sakte hain.";
      $("#evGuideProgress", panel).textContent = "COMPLETED";
      $("#evGuidePoint", panel).textContent = "✦ SHABASH!";
      $("#evGuidePrev", panel).hidden = true;
      $("#evGuideSkip", panel).hidden = true;
      $("#evGuideNext", panel).textContent = "Done ✓";
      clearHighlight();
      placePanel(null);
      return;
    }
    currentIndex += 1;
    updatePanel(steps[currentIndex]);
  });
  $("#evGuideSkip", panel).addEventListener("click", () => finishGuide(true));
  $("#evGuideClose", panel).addEventListener("click", () => finishGuide(true));
  launcher.addEventListener("click", startGuide);
  window.addEventListener("resize", () => {
    if (!panel.hidden && !userMovedPanel) placePanel(activeTarget);
  }, { passive: true });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) finishGuide(true);
  });

  // The guide can be moved out of the student's way on phones and desktops.
  const dragHandle = $(`[data-ev-guide-drag]`, panel);
  dragHandle.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button")) return;
    const rect = panel.getBoundingClientRect();
    dragState = { id: event.pointerId, startX: event.clientX, startY: event.clientY, left: rect.left, top: rect.top };
    dragHandle.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  });
  dragHandle.addEventListener("pointermove", (event) => {
    if (!dragState || dragState.id !== event.pointerId) return;
    const dx = event.clientX - dragState.startX;
    const dy = event.clientY - dragState.startY;
    if (Math.abs(dx) + Math.abs(dy) > 4) userMovedPanel = true;
    const width = panel.offsetWidth;
    const height = panel.offsetHeight;
    const left = Math.max(8, Math.min(window.innerWidth - width - 8, dragState.left + dx));
    const top = Math.max(8, Math.min(window.innerHeight - height - 8, dragState.top + dy));
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
    panel.style.right = "auto";
    panel.style.bottom = "auto";
  });
  const stopDrag = (event) => { if (dragState && dragState.id === event.pointerId) dragState = null; };
  dragHandle.addEventListener("pointerup", stopDrag);
  dragHandle.addEventListener("pointercancel", stopDrag);

  // First visit: start automatically after the page content is ready. Students can
  // skip it; the small floating Guide button remains available for replay.
  if (!safeStore.get(doneKey)) {
    window.setTimeout(() => {
      if (safeStore.get(doneKey) || panel.hidden === false) return;
      startGuide();
    }, 1350);
  }
})();
