(() => {
  "use strict";

  const stage = document.getElementById("teachersStage");
  const actors = document.getElementById("teachersActors");
  if (!stage || !actors || stage.dataset.built === "true") return;
  stage.dataset.built = "true";

  const roleText = document.getElementById("teacherFocusRole");
  const caption = document.getElementById("teachersStageCaption");
  const replayButton = document.getElementById("teachersReplayButton");
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

  const teachers = [
    {
      id: "sst",
      name: "SST / ENGLISH TEACHER",
      intro: "Hello! I teach Social Science and English. Let’s learn with clarity and confidence.",
      face: "assets/teachers/faces/teacher-sst-face.webp",
      shirt: "#1477a8", shirtLight: "#48a6d0", pants: "#a8a5a0", shoes: "#8a512d", skin: "#b87550", kind: "shirt",
      position: "left"
    },
    {
      id: "maths",
      name: "MATHEMATICS TEACHER",
      intro: "Hello! I teach Mathematics. Let’s make every concept simple, clear and logical.",
      face: "assets/teachers/faces/teacher-maths-face.webp",
      shirt: "#172536", shirtLight: "#405168", pants: "#252b35", shoes: "#111a25", skin: "#b9785d", kind: "pattern",
      position: "center"
    },
    {
      id: "science",
      name: "SCIENCE TEACHER",
      intro: "Hello! I teach Science. Let’s explore how the world works through discovery.",
      face: "assets/teachers/faces/teacher-science-face.webp",
      shirt: "#142e63", shirtLight: "#31528d", pants: "#17284b", shoes: "#101a31", skin: "#b9785f", kind: "suit",
      position: "right"
    }
  ];

  function avatarSvg(t) {
    const p = t.id;
    const body = t.kind === "suit"
      ? `<path class="avatar-shirt" d="M79 180 Q108 159 130 166 Q153 159 181 180 L193 328 Q164 348 130 348 Q96 348 67 328Z" fill="url(#${p}-shirt)"/>
         <path d="M109 170 L130 191 L151 170 L157 324 L103 324Z" fill="#f8f7f0"/>
         <path d="M119 185 L130 203 L141 185 L137 278 L130 291 L123 278Z" fill="#244a91"/>
         <path d="M81 182 L108 174 L126 202 L105 222 L89 208 L97 331 L68 326Z" fill="#102754" opacity=".78"/>
         <path d="M179 182 L152 174 L134 202 L155 222 L171 208 L163 331 L192 326Z" fill="#0c2048" opacity=".72"/>
         <path d="M109 171 L130 191 L151 171" fill="none" stroke="#dfe7f6" stroke-width="5"/>
         <path d="M84 205 L108 230 M176 205 L152 230" stroke="#7891bd" stroke-width="2" opacity=".6"/>`
      : `<path class="avatar-shirt" d="M79 180 Q108 159 130 166 Q153 159 181 180 L193 328 Q164 348 130 348 Q96 348 67 328Z" fill="url(#${p}-shirt)"/>`;

    const shirtDetail = t.kind === "pattern"
      ? `<path d="M83 192 Q130 174 177 192 L186 320 Q130 340 74 320Z" fill="url(#${p}-pattern)" opacity=".42"/>
         <path d="M130 184 L130 326" stroke="#aab7c7" stroke-width="2" opacity=".45"/>
         <path d="M151 210 L176 211 L176 248 L151 248Z" fill="none" stroke="#8292a9" stroke-width="2" opacity=".72"/>
         <path d="M157 219h12 M157 226h12" stroke="#bdcad8" stroke-width="1.6"/>`
      : t.kind === "shirt"
        ? `<path d="M92 179 L113 198 L130 184 L147 198 L168 179" fill="none" stroke="#d0e8f3" stroke-width="4"/>
           <path d="M156 215 L178 215 L178 254 L156 254Z" fill="none" stroke="#b4d9e7" stroke-width="2" opacity=".7"/>
           <path d="M130 203V320" stroke="#bde0ed" stroke-width="2" opacity=".6"/>
           <g fill="#e7f4fa"><circle cx="130" cy="218" r="2.3"/><circle cx="130" cy="244" r="2.3"/><circle cx="130" cy="270" r="2.3"/></g>`
        : `<path d="M130 203V326" stroke="#d5e0f4" stroke-width="1.5" opacity=".5"/>`;

    const shoes = t.kind === "shirt"
      ? `<path d="M83 492 Q103 481 122 493 L135 510 Q131 523 99 522 Q78 520 73 510Z" fill="url(#${p}-shoe)" stroke="#61391e" stroke-width="2"/>
         <path d="M84 499 L126 507 M91 490 L97 514 M112 490 L116 516" stroke="#e6bd83" stroke-width="5" stroke-linecap="round"/>
         <path d="M141 493 Q160 482 180 492 L194 510 Q188 523 159 522 Q139 520 135 510Z" fill="url(#${p}-shoe)" stroke="#61391e" stroke-width="2"/>
         <path d="M144 500 L185 508 M151 490 L157 515 M171 490 L175 516" stroke="#e6bd83" stroke-width="5" stroke-linecap="round"/>`
      : `<path d="M82 491 Q104 482 125 493 L136 509 Q133 522 99 522 Q78 520 73 509Z" fill="url(#${p}-shoe)" stroke="#0b1421" stroke-width="2"/>
         <path d="M136 493 Q159 482 181 492 L195 509 Q190 522 158 522 Q138 520 133 509Z" fill="url(#${p}-shoe)" stroke="#0b1421" stroke-width="2"/>
         <path d="M96 498 L118 500 M155 498 L179 500" stroke="#dbe6f5" stroke-width="2" opacity=".55"/>`;

    return `<svg class="teacher-avatar-svg teacher-avatar-${p}" viewBox="0 0 260 560" role="img" aria-label="Animated 3D-style ${t.name.toLowerCase()} character">
      <defs>
        <linearGradient id="${p}-skin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e3a27b"/><stop offset=".42" stop-color="${t.skin}"/><stop offset="1" stop-color="#81503d"/></linearGradient>
        <linearGradient id="${p}-shirt" x1="0" y1="0" x2="1" y2=".3"><stop offset="0" stop-color="${t.shirtLight}"/><stop offset=".38" stop-color="${t.shirt}"/><stop offset=".76" stop-color="${t.shirtLight}"/><stop offset="1" stop-color="#101c32" stop-opacity=".8"/></linearGradient>
        <linearGradient id="${p}-pants" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#111c2b"/><stop offset=".45" stop-color="${t.pants}"/><stop offset=".72" stop-color="${t.pants}"/><stop offset="1" stop-color="#111c2b"/></linearGradient>
        <linearGradient id="${p}-shoe" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8d8c88"/><stop offset=".45" stop-color="${t.shoes}"/><stop offset="1" stop-color="#141a21"/></linearGradient>
        <linearGradient id="${p}-book" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf2"/><stop offset="1" stop-color="#e6d6a8"/></linearGradient>
        <pattern id="${p}-pattern" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M3 3l5 5-5 5M14 2l4 4-4 4" fill="none" stroke="#9eacbf" stroke-width="1.2" opacity=".7"/><circle cx="14" cy="15" r="1.5" fill="#d6dce7" opacity=".55"/></pattern>
        <clipPath id="${p}-face-clip"><ellipse cx="130" cy="103" rx="57" ry="72"/></clipPath>
        <filter id="${p}-soft-shadow" x="-40%" y="-30%" width="180%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>
      </defs>
      <ellipse class="avatar-ground-shadow" cx="130" cy="535" rx="73" ry="12" fill="#14243b" opacity=".18" filter="url(#${p}-soft-shadow)"/>
      <g class="avatar-legs">
        <g class="avatar-leg avatar-leg-left">
          <path d="M88 319 Q108 329 130 323 L126 482 Q116 496 91 493 L78 343Z" fill="url(#${p}-pants)" stroke="#101b2d" stroke-width="2"/>
          <path d="M105 332 L104 478" stroke="#e5e9ef" stroke-width="2" opacity=".19"/>
          <path d="M87 343 L122 344" stroke="#fff" stroke-width="1.5" opacity=".15"/>
          <path d="M92 484 L121 486" stroke="#dce4ed" stroke-width="2" opacity=".28"/>
        </g>
        <g class="avatar-leg avatar-leg-right">
          <path d="M130 323 Q153 329 174 319 L182 343 L169 493 Q146 497 134 482Z" fill="url(#${p}-pants)" stroke="#101b2d" stroke-width="2"/>
          <path d="M151 333 L155 480" stroke="#fff" stroke-width="2" opacity=".2"/>
          <path d="M139 344 L177 343" stroke="#fff" stroke-width="1.5" opacity=".13"/>
          <path d="M140 484 L169 486" stroke="#dce4ed" stroke-width="2" opacity=".26"/>
        </g>
      </g>
      <g class="avatar-shoes">${shoes}</g>
      <g class="avatar-upper">
        <path d="M109 145 L151 145 L154 185 L106 185Z" fill="url(#${p}-skin)"/>
        ${body}
        ${shirtDetail}
        <path d="M82 188 Q65 208 67 245 Q70 267 91 279" fill="none" stroke="url(#${p}-shirt)" stroke-width="29" stroke-linecap="round"/>
        <path d="M178 188 Q195 208 193 245 Q190 267 169 279" fill="none" stroke="url(#${p}-shirt)" stroke-width="29" stroke-linecap="round"/>
        <g class="avatar-arm avatar-arm-left">
          <path d="M67 244 Q72 264 105 282" fill="none" stroke="url(#${p}-skin)" stroke-width="18" stroke-linecap="round"/>
          <path d="M101 276 Q109 276 115 284" fill="none" stroke="url(#${p}-skin)" stroke-width="15" stroke-linecap="round"/>
        </g>
        <g class="avatar-arm avatar-arm-right">
          <path d="M193 244 Q188 264 155 282" fill="none" stroke="url(#${p}-skin)" stroke-width="18" stroke-linecap="round"/>
          <path d="M159 276 Q151 276 145 284" fill="none" stroke="url(#${p}-skin)" stroke-width="15" stroke-linecap="round"/>
        </g>
        <g class="avatar-welcome-book">
          <path d="M99 263 Q116 256 130 267 Q145 256 161 263 L161 307 Q145 301 130 312 Q115 301 99 307Z" fill="url(#${p}-book)" stroke="#b88b29" stroke-width="3"/>
          <path d="M130 267 V311" stroke="#9f7726" stroke-width="3"/>
          <path d="M105 273 Q116 269 124 275 M105 281 Q116 277 124 283 M105 289 Q116 285 124 291 M136 275 Q145 269 155 273 M136 283 Q145 277 155 281 M136 291 Q145 285 155 289" stroke="#8a7950" stroke-width="1.7" fill="none" opacity=".86"/>
          <path d="M101 260 Q115 253 130 264 Q145 253 159 260" stroke="#f6d66d" stroke-width="3" fill="none"/>
        </g>
      </g>
      <g class="avatar-head">
        <ellipse cx="73" cy="106" rx="10" ry="17" fill="url(#${p}-skin)"/>
        <ellipse cx="187" cy="106" rx="10" ry="17" fill="url(#${p}-skin)"/>
        <ellipse cx="130" cy="103" rx="59" ry="74" fill="url(#${p}-skin)" stroke="#704634" stroke-width="2"/>
        <image href="${t.face}" x="70" y="25" width="120" height="155" preserveAspectRatio="xMidYMid slice" clip-path="url(#${p}-face-clip)"/>
        <path d="M75 90 Q67 43 104 26 Q141 12 171 34 Q195 52 185 91 Q171 67 151 58 Q126 72 103 60 Q88 68 75 90Z" fill="#151b25" opacity=".16"/>
        <path d="M82 157 Q130 181 178 157" fill="none" stroke="#7e4c3d" stroke-width="1.3" opacity=".2"/>
      </g>
    </svg>`;
  }

  teachers.forEach((teacher, index) => {
    const figure = document.createElement("figure");
    figure.className = `teacher-character teacher-character-${teacher.id}`;
    figure.dataset.teacher = teacher.id;
    figure.style.setProperty("--teacher-order", index);
    figure.setAttribute("aria-label", teacher.name);
    figure.innerHTML = `${avatarSvg(teacher)}<figcaption class="visually-hidden">${teacher.name}</figcaption>`;
    actors.appendChild(figure);
  });

  const sequence = [
    { at: 0, phase: "start", role: "", caption: "Our teachers are ready to welcome you." },
    { at: 180, phase: "walking", role: "", caption: "Our teachers are walking in…" },
    { at: 3500, phase: "group", role: "WELCOME TO EZEE VISION CHAMPUA", caption: "Three teachers. One learning team." },
    { at: 5200, phase: "focus-sst", role: "SST / ENGLISH TEACHER", caption: "Hello! I teach Social Science and English. Let’s learn with clarity and confidence." },
    { at: 8500, phase: "focus-maths", role: "MATHEMATICS TEACHER", caption: "Hello! I teach Mathematics. Let’s make every concept simple, clear and logical." },
    { at: 11800, phase: "focus-science", role: "SCIENCE TEACHER", caption: "Hello! I teach Science. Let’s explore how the world works through discovery." },
    { at: 15100, phase: "final", role: "OUR DEDICATED TEACHERS", caption: "Learn · Prepare · Achieve" },
    { at: 17800, phase: "done", role: "WELCOME TO OUR LEARNING FAMILY", caption: "Replay the introduction anytime." }
  ];

  let timers = [];
  let startedOnce = false;

  function clearSequence() {
    timers.forEach((timer) => window.clearTimeout(timer));
    timers = [];
  }

  function setPhase(item) {
    stage.dataset.phase = item.phase;
    if (roleText) roleText.textContent = item.role;
    if (caption) caption.textContent = item.caption;
  }

  function playIntroduction() {
    clearSequence();
    stage.dataset.phase = "start";
    if (roleText) roleText.textContent = "";
    if (caption) caption.textContent = "Our teachers are getting ready to welcome you.";
    if (reducedMotion) {
      setPhase({ phase: "final", role: "SST / ENGLISH · MATHEMATICS · SCIENCE", caption: "Welcome to EZEE VISION CHAMPUA." });
      return;
    }
    void stage.offsetWidth;
    sequence.forEach((item) => {
      timers.push(window.setTimeout(() => setPhase(item), item.at));
    });
  }

  replayButton?.addEventListener("click", playIntroduction);

  if ("IntersectionObserver" in window && !reducedMotion) {
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting && !startedOnce) {
        startedOnce = true;
        observer.disconnect();
        playIntroduction();
      }
    }, { threshold: 0.18, rootMargin: "0px 0px -4% 0px" });
    observer.observe(stage);
  } else {
    startedOnce = true;
    playIntroduction();
  }

  window.addEventListener("pagehide", clearSequence, { once: true });
})();
