(() => {
  "use strict";

  const stage = document.getElementById("teachersStage");
  if (!stage) return;

  const replayButton = document.getElementById("teachersReplayButton");
  const roleText = document.getElementById("teacherFocusRole");
  const caption = document.getElementById("teachersStageCaption");
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

  const sequence = [
    { at: 0, phase: "walking", role: "", caption: "Our teachers are arriving…" },
    { at: 2650, phase: "group", role: "", caption: "Three teachers. One learning team." },
    { at: 4300, phase: "focus-sst", role: "SST / ENGLISH TEACHER", caption: "Social Science and English" },
    { at: 7300, phase: "focus-maths", role: "MATHEMATICS TEACHER", caption: "Concept clarity and problem solving" },
    { at: 10300, phase: "focus-science", role: "SCIENCE TEACHER", caption: "Science through clear explanations" },
    { at: 13300, phase: "final", role: "OUR DEDICATED TEACHERS", caption: "Learn · Prepare · Achieve" },
    { at: 15800, phase: "done", role: "MEET OUR TEACHERS", caption: "Replay the introduction anytime." }
  ];

  let timers = [];
  let startedOnce = false;
  let isRunning = false;

  // If an image ever fails to load, hide it cleanly instead of displaying its alt text.
  stage.querySelectorAll(".teacher-character img").forEach((img) => {
    img.addEventListener("error", () => {
      img.hidden = true;
      img.closest(".teacher-character")?.classList.add("teacher-image-unavailable");
    }, { once: true });
  });

  function clearSequence() {
    timers.forEach((timer) => window.clearTimeout(timer));
    timers = [];
  }

  function setPhase(item) {
    stage.dataset.phase = item.phase;
    if (roleText) roleText.textContent = item.role;
    if (caption) caption.textContent = item.caption;
    if (item.phase !== "walking") stage.classList.remove("is-walking");
    else stage.classList.add("is-walking");
    if (item.phase === "done") isRunning = false;
  }

  function playIntroduction() {
    clearSequence();
    isRunning = true;
    stage.classList.remove("is-walking");
    stage.dataset.phase = "start";
    if (roleText) roleText.textContent = "";
    if (caption) caption.textContent = "Our teachers are getting ready…";

    if (reducedMotion) {
      stage.dataset.phase = "final";
      if (roleText) roleText.textContent = "SST / ENGLISH · MATHEMATICS · SCIENCE";
      if (caption) caption.textContent = "Meet our teachers.";
      isRunning = false;
      return;
    }

    // Force a layout pass so the entrance transition always restarts on Replay.
    void stage.offsetWidth;

    sequence.forEach((item) => {
      const timer = window.setTimeout(() => setPhase(item), item.at);
      timers.push(timer);
    });
  }

  replayButton?.addEventListener("click", playIntroduction);

  // Start once when the open stage is first brought into view.
  if ("IntersectionObserver" in window && !reducedMotion) {
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[0];
      if (entry?.isIntersecting && !startedOnce) {
        startedOnce = true;
        observer.disconnect();
        playIntroduction();
      }
    }, { threshold: 0.34, rootMargin: "0px 0px -6% 0px" });
    observer.observe(stage);
  } else {
    startedOnce = true;
    playIntroduction();
  }

  window.addEventListener("pagehide", clearSequence, { once: true });
})();
