(() => {
  "use strict";

  const shell = document.querySelector(".teachers-showcase-shell");
  if (!shell) return;

  const replayButton = document.getElementById("teachersReplayButton");
  const caption = document.getElementById("teachersStageCaption");
  const characters = [
    { selector: ".teacher-character-sst", text: "SST / English Teacher — building strong understanding across subjects and language." },
    { selector: ".teacher-character-maths", text: "Mathematics Teacher — helping students understand concepts step by step." },
    { selector: ".teacher-character-science", text: "Science Teacher — making scientific concepts easier to explore." }
  ];
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  let replayTimer = null;
  let captionTimers = [];
  let started = false;

  const clearTimers = () => {
    if (replayTimer) window.clearTimeout(replayTimer);
    captionTimers.forEach(window.clearTimeout);
    captionTimers = [];
  };

  function setCaption(text) {
    if (caption) caption.textContent = text;
  }

  function playIntro() {
    clearTimers();
    shell.classList.remove("is-playing", "is-finished");
    shell.querySelectorAll(".teacher-character").forEach((item) => item.classList.remove("is-highlighted"));

    if (reducedMotion) {
      shell.classList.add("is-static");
      setCaption("Meet our teachers: SST / English · Mathematics · Science.");
      return;
    }

    // Force reflow so Replay reliably restarts the full CSS timeline.
    void shell.offsetWidth;
    shell.classList.add("is-playing");
    setCaption("Our teachers are arriving…");

    const phases = [
      { at: 4100, index: 0 },
      { at: 6000, index: 1 },
      { at: 7300, index: 2 }
    ];
    phases.forEach(({ at, index }) => {
      const timer = window.setTimeout(() => {
        shell.querySelectorAll(".teacher-character").forEach((item) => item.classList.remove("is-highlighted"));
        const active = shell.querySelector(characters[index].selector);
        active?.classList.add("is-highlighted");
        setCaption(characters[index].text);
      }, at);
      captionTimers.push(timer);
    });

    replayTimer = window.setTimeout(() => {
      shell.querySelectorAll(".teacher-character").forEach((item) => item.classList.remove("is-highlighted"));
      shell.classList.remove("is-playing");
      shell.classList.add("is-finished");
      setCaption("Meet our faculty: SST / English · Mathematics · Science. Replay the introduction anytime.");
    }, 8350);
  }

  if (replayButton) replayButton.addEventListener("click", playIntro);

  // Autoplay the walk-in only when the faculty section scrolls into view.
  if ("IntersectionObserver" in window && !reducedMotion) {
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[0];
      if (entry?.isIntersecting && !started) {
        started = true;
        observer.disconnect();
        playIntro();
      }
    }, { threshold: 0.28, rootMargin: "0px 0px -5% 0px" });
    observer.observe(shell);
  } else {
    started = true;
    playIntro();
  }
})();
