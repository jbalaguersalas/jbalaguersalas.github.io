// Shema's portfolio. Without GSAP, or with reduced motion, everything still renders, just static.
(() => {
  const root = document.documentElement;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const animate = typeof window.gsap !== "undefined" && !reducedMotion;
  const styles = getComputedStyle(root);
  const cssVar = (name) => styles.getPropertyValue(name).trim();
  // $ finds the first element that matches a CSS selector; $$ finds all of them, as an array
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

  const EMAIL = "paysecuredev@protonmail.com";
  const GITHUB_USER = "jbalaguersalas";
  const NEW_TAB_TEXT = " (se abre en otra pestaña)";
  const NEW_TAB_NOTE = `<span class="sr-only">${NEW_TAB_TEXT}</span>`;

  const projects = $$(".project");
  const filters = $$(".filter");
  const isVisible = (project) => !project.classList.contains("is-hidden");
  const tagsOf = (project) => project.dataset.tags.split(" ");

  // Scrolls an element into view; swapped for Lenis' smooth version when it loads
  let scrollToEl = (el) => el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });

  setupThemeToggle();
  setupMonths();
  setupCopyEmail();
  setupCodePanels();
  setupFilters();
  setupTechChips();
  setupGithubActivity();
  setupCursorGlow();
  setupWand();
  setupNavbar();
  setupAsciiBand();
  wakeRenderApis();
  setupTimeline();
  setupHeroLight();
  setupProgressBolt();
  setupGitBranch();
  root.classList.add("ready");
  if (animate) setupAnimations();

  /* ---------- Months in the bootcamp, counted from the start so the bar never goes stale ---------- */
  function setupMonths() {
    const list = $(".months");
    if (!list) return;
    const start = new Date(2026, 8), now = new Date(); // September 2026
    const done = Math.max(0, (now.getFullYear() - start.getFullYear()) * 12 + now.getMonth() - start.getMonth());
    const monthName = new Intl.DateTimeFormat("es", { month: "short" });
    // "sept." -> "Sep"
    const label = (index) => { const name = monthName.format(new Date(2026, 8 + index)).slice(0, 3); return name[0].toUpperCase() + name.slice(1); };
    // innerHTML is safe here: label() returns a browser-formatted month abbreviation (our
    // own Date objects fed into Intl.DateTimeFormat), not anything from user input or an API.
    const items = Array.from({ length: done }, (_, index) => `<li class="done"><span>${label(index)}</span></li>`);
    list.innerHTML = [...items, '<li class="current"><span>Ahora</span></li>'].join("");
    list.style.gridTemplateColumns = `repeat(${done + 1}, minmax(0, 1fr))`;
  }

  /* ---------- Theme: dark by default; the button switches to light and remembers the choice ---------- */
  function setupThemeToggle() {
    const button = $(".theme-toggle");
    if (!button) return;
    const isLight = () => root.dataset.theme === "light";
    const sync = () => {
      button.setAttribute("aria-label", isLight() ? "Cambiar a tema oscuro" : "Cambiar a tema claro");
      $('meta[name="theme-color"]').content = cssVar("--bg");
    };
    sync();
    const toggle = () => {
      if (isLight()) root.removeAttribute("data-theme");
      else root.dataset.theme = "light";
      try { localStorage.setItem("theme", isLight() ? "light" : "dark"); } catch { /* storage blocked: the theme still changes, it just isn't remembered */ }
      sync();
      document.dispatchEvent(new Event("themechange")); // the canvas animations read their colours again
    };
    // A soft cross-fade between themes where the browser supports it
    button.addEventListener("click", () => {
      if (document.startViewTransition && !reducedMotion) document.startViewTransition(toggle);
      else toggle();
    });
  }

  /* ---------- Copy email ---------- */
  function setupCopyEmail() {
    const button = $("#copy-email"), notice = $("#notice");
    if (!button) return;
    let resetTimer;
    button.addEventListener("click", async () => {
      clearTimeout(resetTimer);
      try {
        await navigator.clipboard.writeText(EMAIL);
        notice.textContent = "Correo copiado.";
        button.textContent = "Copiado";
      } catch {
        notice.textContent = `No he podido copiarlo. El correo es ${EMAIL}`;
      }
      resetTimer = setTimeout(() => { notice.textContent = ""; button.textContent = "Copiar correo"; }, 2500);
    });
  }

  /* ---------- Code panels: one span per line, plus the line-scan highlight ---------- */
  function setupCodePanels() {
    $$(".panel pre").forEach((pre) => {
      // innerHTML reads our own static HTML from the page, never from user input or an API.
      // It wraps each line in a <span> for the scan animation; the content itself doesn't change.
      pre.innerHTML = pre.innerHTML.split("\n").map((line) => `<span class="code-line">${line || " "}</span>`).join("");
      pre.insertAdjacentHTML("afterbegin", '<span class="line-scan"></span>'); // our own static markup
    });
    // NEW_TAB_NOTE is a constant we define above — not user data — so insertAdjacentHTML is safe.
    $$('a[target="_blank"]').forEach((link) => link.insertAdjacentHTML("beforeend", NEW_TAB_NOTE));
  }

  /* ---------- Project filters ---------- */
  function setupFilters() {
    const underline = $(".filter-underline");
    const gridTitles = $$(".grid-title");
    const moveUnderline = (button = $(".filter.is-active")) => {
      if (underline && button) underline.style.transform = `translateX(${button.offsetLeft}px) scaleX(${button.offsetWidth / 100})`;
    };
    moveUnderline();
    document.fonts?.ready.then(() => moveUnderline());
    // On mobile the tabs scroll sideways: the fade hint goes away at the end
    const bar = $(".filters");
    bar?.addEventListener("scroll", () => bar.classList.toggle("at-end", bar.scrollLeft + bar.clientWidth >= bar.scrollWidth - 1), { passive: true });
    addEventListener("resize", () => moveUnderline());

    // Counters are computed so they never get out of date when projects are added
    filters.forEach((button) => {
      const tag = button.dataset.filter, count = $("sup", button);
      if (count) count.textContent = tag === "all" ? projects.length : projects.filter((project) => tagsOf(project).includes(tag)).length;
    });

    const applyFilter = (tag) => {
      projects.forEach((project) => project.classList.toggle("is-hidden", tag !== "all" && !tagsOf(project).includes(tag)));
      // A group left without projects hides its title too
      gridTitles.forEach((title) => {
        const grid = title.nextElementSibling;
        title.classList.toggle("is-empty", !!grid && !$$(".project:not(.is-hidden)", grid).length);
      });
    };

    // Fade out, filter, fade in: moving the cards between positions made them overlap mid-way
    let transition = null;
    filters.forEach((button) => button.addEventListener("click", () => {
      filters.forEach((other) => {
        other.classList.toggle("is-active", other === button);
        other.setAttribute("aria-pressed", String(other === button));
      });
      moveUnderline(button);
      const tag = button.dataset.filter;
      if (!animate) return applyFilter(tag);
      // Fast clicks: kill the half-done transition and start from a clean state
      transition?.kill();
      gsap.killTweensOf(projects);
      transition = gsap.to(projects.filter(isVisible), {
        opacity: 0, y: 12, duration: 0.18, ease: "power2.in",
        onComplete: () => {
          applyFilter(tag);
          gsap.set(projects, { clearProps: "opacity,transform" });
          ScrollTrigger.refresh();
          transition = gsap.fromTo(projects.filter(isVisible), { opacity: 0, y: 28 },
            { opacity: 1, y: 0, duration: 0.5, stagger: 0.05, ease: "power3.out", clearProps: "opacity,transform" });
        },
      });
    }));
  }

  /* ---------- Tech chips: count the projects using each one; click to highlight them ---------- */
  function setupTechChips() {
    const uses = (project, tech) => {
      const name = tech.toLowerCase();
      return $$(".chips span", project).some((chip) => chip.textContent.trim().toLowerCase() === name) || tagsOf(project).includes(name);
    };
    let timer;
    const clearHighlight = () => {
      clearTimeout(timer);
      projects.forEach((project) => project.classList.remove("is-highlighted", "is-dimmed"));
    };

    $$(".tech").forEach((chip) => {
      const tech = chip.textContent.trim();
      const count = projects.filter((project) => uses(project, tech)).length;
      if (!count) { // nothing to show: becomes plain text
        const span = document.createElement("span");
        span.className = "tech"; span.textContent = tech;
        return chip.replaceWith(span);
      }
      chip.dataset.n = count;
      chip.insertAdjacentHTML("beforeend", `<sup aria-hidden="true">${count}</sup>`);
      const whatToSee = count === 1 ? "el proyecto que la usa" : `los ${count} proyectos que la usan`;
      // The label starts with the visible text (name + count), so screen readers match what sighted users see
      chip.setAttribute("aria-label", `${tech}${count}: ver ${whatToSee}`);
      chip.addEventListener("click", () => {
        const all = $('.filter[data-filter="all"]');
        if (all && !all.classList.contains("is-active")) all.click();
        clearHighlight();
        projects.forEach((project) => project.classList.add(uses(project, tech) ? "is-highlighted" : "is-dimmed"));
        scrollToEl(projects.find((project) => project.classList.contains("is-highlighted")));
        timer = setTimeout(clearHighlight, 5000);
      });
    });
    filters.forEach((filter) => filter.addEventListener("click", clearHighlight));
  }

  /* ---------- Live GitHub activity (cached for 10 minutes per session) ---------- */
  function setupGithubActivity() {
    const list = $("#activity");
    if (!list) return;

    const icon = (d) => `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
    const ICONS = {
      push: icon('<path d="M8 13V3M4 7l4-4 4 4"/>'),
      merge: icon('<circle cx="4" cy="3.5" r="1.5"/><circle cx="4" cy="12.5" r="1.5"/><circle cx="12" cy="8" r="1.5"/><path d="M4 5v6M4 5c0 3 2 3 6.5 3"/>'),
      pr: icon('<circle cx="4" cy="3.5" r="1.5"/><circle cx="4" cy="12.5" r="1.5"/><circle cx="12" cy="12.5" r="1.5"/><path d="M4 5v6M12 11V6.5c0-1.5-1-2.5-2.5-2.5H7"/>'),
      create: icon('<path d="M8 3v10M3 8h10"/>'),
      other: icon('<circle cx="8" cy="8" r="2"/>'),
    };

    // The icons are our own fixed markup, so turning them into nodes here is safe (a fresh copy per use)
    const makeIcon = (markup) => {
      const template = document.createElement("template");
      template.innerHTML = markup;
      return template.content.firstElementChild;
    };

    // Small helper: a <span> with a class and text inside (the text is never read as HTML)
    const span = (className, text = "") => {
      const node = document.createElement("span");
      node.className = className;
      node.textContent = text;
      return node;
    };

    // Returns [icon, Spanish description] for a GitHub event
    const describe = ({ type, payload = {} }) => {
      switch (type) {
        case "PushEvent": {
          const commits = payload.size || (payload.commits || []).length;
          return [ICONS.push, commits > 1 ? `Subí ${commits} commits a` : "Subí cambios a"];
        }
        case "PullRequestEvent":
          if (payload.action === "merged" || (payload.action === "closed" && payload.pull_request?.merged)) return [ICONS.merge, "Fusioné un pull request en"];
          return [ICONS.pr, payload.action === "opened" ? "Abrí un pull request en" : "Pull request en"];
        case "PullRequestReviewEvent":
          return [ICONS.pr, "Revisé un pull request en"];
        case "IssueCommentEvent":
        case "PullRequestReviewCommentEvent":
          return [ICONS.other, "Comenté en"];
        case "CreateEvent":
          return [ICONS.create, payload.ref_type === "repository" ? "Creé el repositorio" : "Creé una rama en"];
        default:
          return null; // forks, stars, deleted branches...: not worth showing
      }
    };

    // GitHub repo names are "owner/repo". This guard prevents an unexpected API value
    // from ending up as part of a URL or leaking into the DOM in an unexpected way.
    // Starts with alphanumeric to avoid names like ".." or names beginning with a dot.
    const SAFE_REPO = /^[a-zA-Z0-9][\w.-]*\/[a-zA-Z0-9][\w.-]*$/;

    // "hace 3 horas": counts in seconds, then minutes, hours... until the number is small enough.
    // Returns "" if the date string is invalid so it never shows "undefined" on screen.
    const relative = new Intl.RelativeTimeFormat("es", { numeric: "auto" });
    const timeAgo = (date) => {
      let amount = (new Date(date) - Date.now()) / 1000;
      if (!isFinite(amount)) return ""; // guard: bad date from the API → show nothing
      for (const [limit, unit] of [[60, "second"], [60, "minute"], [24, "hour"], [7, "day"], [4.35, "week"], [12, "month"], [Infinity, "year"]]) {
        if (Math.abs(amount) < limit) return relative.format(Math.round(amount), unit);
        amount /= limit;
      }
      return ""; // should never reach here (Infinity catches everything), but just in case
    };

    // One list item: icon, what happened, repo and time, as a link that opens in a new tab.
    // Every value that comes from the API goes through textContent or a fixed URL prefix,
    // never through innerHTML, so a crafted repo name or event text cannot inject HTML.
    const activityItem = (event) => {
      const [svg, what] = describe(event);
      const repo = event.repo.name.replace(`${GITHUB_USER}/`, "");

      const iconBox = span("activity-icon");
      iconBox.setAttribute("aria-hidden", "true");
      iconBox.append(makeIcon(svg));

      const text = span("activity-text");
      text.append(span("activity-what", what), span("activity-repo", repo), span("activity-when", timeAgo(event.created_at)));

      const link = document.createElement("a");
      link.href = `https://github.com/${event.repo.name}`; // safe: prefix is ours, name passed SAFE_REPO
      link.target = "_blank";
      link.rel = "noopener";
      link.append(iconBox, text, span("sr-only", NEW_TAB_TEXT)); // screen readers hear that it opens a new tab

      const item = document.createElement("li");
      item.append(link);
      return item;
    };

    // GitHub only allows 60 requests an hour without a login: keep the answer for 10 minutes
    const fetchCached = async (url, key) => {
      try {
        const cached = JSON.parse(sessionStorage.getItem(key));
        if (cached && Date.now() - cached.t < 10 * 60 * 1000) return cached.d;
      } catch { /* no storage */ }
      const response = await fetch(url, { headers: { Accept: "application/vnd.github+json" } });
      if (!response.ok) throw new Error(response.status);
      const data = await response.json();
      try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), d: data })); } catch { /* no storage */ }
      return data;
    };

    fetchCached(`https://api.github.com/users/${GITHUB_USER}/events/public?per_page=30`, "gh-events").then((events) => {
      // One entry per (event type, repo), latest four.
      // SAFE_REPO rejects any event whose repo name doesn't look like "owner/repo".
      const seen = new Set();
      const isNew = (event) => !seen.has(event.type + event.repo.name) && seen.add(event.type + event.repo.name);
      const latest = events.filter((event) => SAFE_REPO.test(event.repo.name) && describe(event) && isNew(event)).slice(0, 4);
      if (!latest.length) throw new Error("empty");
      list.replaceChildren(...latest.map(activityItem));
      if (animate) gsap.from($$("li", list), { opacity: 0, y: 10, duration: 0.5, stagger: 0.08, ease: "power2.out" });
    }).catch(() => {
      const iconBox = span("activity-icon", "•");
      iconBox.setAttribute("aria-hidden", "true");
      const text = span("activity-text");
      text.append(span("activity-what", "Ahora mismo no puedo cargar mi actividad."), span("activity-when", "Puedes verla en mi perfil de GitHub."));
      const item = document.createElement("li");
      item.append(iconBox, text);
      list.replaceChildren(item);
    });
  }

  /* ---------- Glow that follows the cursor on panels, cards and the tools grid ---------- */
  function setupCursorGlow() {
    $$(".panel, .tools, .card, .dossier").forEach((box) => box.addEventListener("pointermove", (event) => {
      const rect = box.getBoundingClientRect();
      box.style.setProperty("--x", `${event.clientX - rect.left}px`);
      box.style.setProperty("--y", `${event.clientY - rect.top}px`);
    }));
  }

  /* ---------- Magic wand: the toy page changes colour, with sparks ---------- */
  function setupWand() {
    const panel = $(".panel-wand");
    if (!panel) return;
    const words = $$(".wand-page .w", panel);
    let lastWord = null, lastSpark = 0;
    // Next of the four colours (data-c = 1..4, see style.css)
    const paint = (word) => {
      word.dataset.c = String(((Number(word.dataset.c) || 0) % 4) + 1);
      word.classList.add("is-touched");
      setTimeout(() => word.classList.remove("is-touched"), 250);
    };
    panel.addEventListener("pointermove", (event) => {
      const under = document.elementFromPoint(event.clientX, event.clientY);
      if (words.includes(under) && under !== lastWord) { paint(under); lastWord = under; }
      const now = performance.now();
      if (!animate || now - lastSpark <= 28) return; // one spark every 28 ms at most, even with a fast mouse
      lastSpark = now;
      const rect = panel.getBoundingClientRect();
      const spark = document.createElement("span");
      spark.className = "spark";
      spark.style.left = `${event.clientX - rect.left}px`;
      spark.style.top = `${event.clientY - rect.top}px`;
      spark.style.background = cssVar(`--wand-${1 + Math.floor(Math.random() * 4)}`);
      panel.appendChild(spark);
      gsap.to(spark, {
        x: gsap.utils.random(-24, 24), y: gsap.utils.random(-30, 10), scale: 0, opacity: 0,
        duration: gsap.utils.random(0.5, 0.9), ease: "power2.out", onComplete: () => spark.remove(),
      });
    });
    panel.addEventListener("pointerleave", () => (lastWord = null));
  }

  /* ---------- Navbar: hides when scrolling down, comes back up; marks the current section ---------- */
  function setupNavbar() {
    const navbar = $(".navbar");
    let lastY = scrollY;
    addEventListener("scroll", () => {
      navbar.classList.toggle("is-hidden", scrollY > lastY && scrollY > 300);
      navbar.classList.toggle("is-solid", scrollY > 80);
      lastY = scrollY;
    }, { passive: true });

    const links = $$(".navbar-links a");
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) links.forEach((link) => link.classList.toggle("is-current", link.getAttribute("href") === `#${entry.target.id}`));
    }), { rootMargin: "-45% 0px -50% 0px" });
    links.forEach((link) => { const section = $(link.getAttribute("href")); if (section) observer.observe(section); });
  }

  /* ---------- ASCII band: two hands about to touch ----------
     img/manos.jpg as characters (darker pixel, lighter character). The pointer is a torch; near the gap
     between the fingertips a spark grows, and touching it (or tapping, on mobile) fires a bolt. */
  function setupAsciiBand() {
    const canvas = $("#ascii");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const RAMP = " .:;coxO%#@"; // from empty to full; no - = + (they draw horizontal stripes)
    const SPARK_CHARS = "*+#%@&$/\\|<>";
    const LEFT_TIP = { x: 0.491, y: 0.525 }, RIGHT_TIP = { x: 0.517, y: 0.496 }; // index fingertips, as a fraction of the photo
    const OFF = { x: -999, y: -999 };
    // Colours live in CSS (--ascii-*) and are read again when the theme changes
    let colLow, colMid, colHigh, colLight, colCore, colTip, colHalo, colHaloClear, boltBlur;
    const readColors = () => {
      [colLow, colMid, colHigh, colLight, colCore, colTip, colHalo, colHaloClear] = [
        "--ascii-low", "--ascii-mid", "--ascii-high", "--ascii-bolt", "--ascii-core", "--ascii-tip", "--ascii-halo", "--ascii-halo-clear",
      ].map(cssVar);
      boltBlur = Number(cssVar("--ascii-blur")) || 16;
    };
    readColors();
    document.addEventListener("themechange", readColors);
    const fontFamily = cssVar("--font-mono");
    const randomSpark = () => SPARK_CHARS[Math.floor(Math.random() * SPARK_CHARS.length)];

    let cellW = 6, cellH = 11, fontSize = 10;
    let width = 0, height = 0, cols = 0, rows = 0, t = 0, onScreen = true, frame = 0;
    let luminance = new Float32Array(0);
    // The surge: when the pointer lets go, electricity runs from both fingertips over the hands and arms
    // like veins: many thin branches that split and spread until they reach the end of the arms.
    // They are drawn with characters: bolt characters on the growing tips and a lavender trail behind.
    const HAND_LEVEL = 0.12;   // cells brighter than this are part of a hand
    const SURGE_TIME = 1.6;    // time for the veins to grow to the end of the arms (t grows ~1 per second)
    const VEIN_TAIL = 40;      // length of the lavender trail behind a growing tip, in cells
    const FRONT = 2;           // what the charge is right on the growing tip of a vein
    const VEINS = 45;          // how many veins are traced from the fingertips each time
    const JOIN_CHANCE = 0.15;  // chance, at each step, that a vein joins one that already exists
    const BOLT_CHARS = "/\\|-+*";
    const NEIGHBOURS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    let handDistance = new Float32Array(0); // steps from each cell to the nearest fingertip, walking over the hand
    let handCells = [];                     // every cell of the hands and arms, from the nearest fingertip to the furthest
    let surgeReach = 1;                     // steps from the fingertips to the furthest point, plus the trail
    let surgeStart = -1, surgeFront = -1, wasTouching = false;
    let tipCells = [];                      // the hand cells where the veins start
    let veinCells = [];                     // the cells of all the veins this time, nearest to the fingertips first
    let rayCharge = new Float32Array(0);    // charge of each cell from the veins this frame
    let tipA = OFF, tipB = OFF, gap = OFF;
    const pointer = { ...OFF, inside: false };
    let ambient = 1;  // overall brightness (dims when the torch comes in)
    let pull = 0;     // 0 far from the gap, 1 on it
    let flash = 0;    // the flash on touch, fading out
    let bolt = null, nextBoltAt = 0, tapUntil = -1;
    let glitchRow = -1, glitchUntil = 0;

    const photo = new Image();
    photo.src = "img/manos.jpg";

    // Fit the photo to the band (centred on the fingertips) and read one brightness value per cell
    function sample() {
      luminance = new Float32Array(cols * rows);
      if (!photo.complete || !photo.naturalWidth) return;
      const photoW = photo.naturalWidth, photoH = photo.naturalHeight;
      const scale = Math.max(width / photoW, (height * 0.62) / photoH);
      const offsetX = width / 2 - ((LEFT_TIP.x + RIGHT_TIP.x) / 2) * photoW * scale;
      const offsetY = (height - photoH * scale) / 2;
      const toPixels = (point) => ({ x: offsetX + point.x * photoW * scale, y: offsetY + point.y * photoH * scale });
      tipA = toPixels(LEFT_TIP); tipB = toPixels(RIGHT_TIP);
      gap = { x: (tipA.x + tipB.x) / 2, y: (tipA.y + tipB.y) / 2 };

      // Draw the photo at its final size and read the pixels back
      const full = document.createElement("canvas");
      full.width = width; full.height = height;
      const fullCtx = full.getContext("2d", { willReadFrequently: true });
      fullCtx.imageSmoothingQuality = "high";
      fullCtx.fillStyle = "#000"; fullCtx.fillRect(0, 0, width, height);
      fullCtx.drawImage(photo, offsetX, offsetY, photoW * scale, photoH * scale);
      let pixels;
      try { pixels = fullCtx.getImageData(0, 0, width, height).data; } catch { return; } // file:// blocks reading the pixels

      const average = averageByCell(pixels);
      const sharp = sharpen(average);
      for (let i = 0; i < sharp.length; i++) {
        const gray = sharp[i];
        luminance[i] = gray < 0.08 ? 0 : Math.min(1, Math.pow((gray - 0.08) / 0.92, 0.75)); // black background stays empty
      }
      measureHandDistance();
    }

    // The hand cell closest to a fingertip (the tip itself can fall on a dark cell), or -1
    function nearestHandCell(tip) {
      const tipCol = Math.round(tip.x / cellW), tipRow = Math.round(tip.y / cellH);
      let best = -1, bestDistance = Infinity;
      for (let r = tipRow - 3; r <= tipRow + 3; r++) {
        for (let c = tipCol - 6; c <= tipCol + 6; c++) {
          if (c < 0 || r < 0 || c >= cols || r >= rows || luminance[r * cols + c] < HAND_LEVEL) continue;
          const distance = Math.hypot((c - tipCol) * cellW, (r - tipRow) * cellH);
          if (distance < bestDistance) { best = r * cols + c; bestDistance = distance; }
        }
      }
      return best;
    }

    // How far each hand cell is from the nearest fingertip, walking only over the hand (a breadth-first search).
    // The electricity spreads in this order: down the finger, over the hand and up the arm to the edge of the band.
    function measureHandDistance() {
      handDistance = new Float32Array(cols * rows).fill(Infinity);
      rayCharge = new Float32Array(cols * rows);
      tipCells = [nearestHandCell(tipA), nearestHandCell(tipB)].filter((i) => i >= 0);
      const queue = [...tipCells];
      queue.forEach((i) => (handDistance[i] = 0));
      for (let head = 0; head < queue.length; head++) {
        const i = queue[head], c = i % cols, r = (i - c) / cols;
        for (const [stepCol, stepRow] of NEIGHBOURS) {
          const nextCol = c + stepCol, nextRow = r + stepRow;
          if (nextCol < 0 || nextRow < 0 || nextCol >= cols || nextRow >= rows) continue;
          const next = nextRow * cols + nextCol;
          if (handDistance[next] !== Infinity || luminance[next] < HAND_LEVEL) continue;
          handDistance[next] = handDistance[i] + 1;
          queue.push(next);
        }
      }
      handCells = queue;
      surgeReach = queue.length ? Math.max(...queue.map(i => handDistance[i])) + VEIN_TAIL : 1; // the furthest cell from the fingertips
    }

    // The average brightness (0 to 1) of the pixels inside each cell. Averaging the whole cell
    // (instead of shrinking the photo in one jump) keeps thin fingers from breaking into noise.
    function averageByCell(pixels) {
      const values = new Float32Array(cols * rows);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x0 = c * cellW, x1 = Math.min(x0 + cellW, width);
          const y0 = r * cellH, y1 = Math.min(y0 + cellH, height);
          let sum = 0;
          for (let y = y0; y < y1; y++) {
            for (let x = x0; x < x1; x++) sum += pixels[(y * width + x) * 4]; // black and white photo: the red channel is enough
          }
          values[r * cols + c] = sum / ((x1 - x0) * (y1 - y0) * 255);
        }
      }
      return values;
    }

    // Make the edges stronger ("unsharp mask"): push each cell away from the blur of its neighbours,
    // so the gaps between fingers get darker and the finger edges get brighter
    function sharpen(values) {
      const SHARPNESS = 1.1;
      const at = (c, r) => values[Math.min(rows - 1, Math.max(0, r)) * cols + Math.min(cols - 1, Math.max(0, c))];
      const result = new Float32Array(values.length);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const blur = (at(c - 1, r - 1) + 2 * at(c, r - 1) + at(c + 1, r - 1)
            + 2 * at(c - 1, r) + 4 * at(c, r) + 2 * at(c + 1, r)
            + at(c - 1, r + 1) + 2 * at(c, r + 1) + at(c + 1, r + 1)) / 16;
          const value = values[r * cols + c];
          result[r * cols + c] = Math.min(1, Math.max(0, value + SHARPNESS * (value - blur)));
        }
      }
      return result;
    }

    function resize() {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      width = canvas.clientWidth; height = canvas.clientHeight;
      const mobile = width < 640;
      [cellW, cellH, fontSize] = mobile ? [4, 7, 7] : [4, 8, 7.5]; // small cells = more detail in the fingers
      canvas.width = width * dpr; canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `500 ${fontSize}px ${fontFamily}`;
      ctx.textBaseline = "top";
      cols = Math.ceil(width / cellW); rows = Math.ceil(height / cellH);
      sample();
    }

    // Lightning shape by midpoint displacement: split each segment and push its midpoint sideways
    function zigzag(a, b, spread, levels) {
      let points = [a, b];
      for (let n = 0; n < levels; n++, spread *= 0.55) {
        const next = [points[0]];
        for (let k = 1; k < points.length; k++) {
          const from = points[k - 1], to = points[k];
          const length = Math.hypot(to.x - from.x, to.y - from.y);
          const push = (Math.random() - 0.5) * spread;
          // The midpoint, moved `push` pixels at a right angle to the segment
          next.push({ x: (from.x + to.x) / 2 - ((to.y - from.y) / length) * push, y: (from.y + to.y) / 2 + ((to.x - from.x) / length) * push }, to);
        }
        points = next;
      }
      return points;
    }

    function newBolt() {
      // Two strands that start and end exactly at the fingertips; branches are sized to the gap so they don't outgrow it
      const gapLength = Math.hypot(tipB.x - tipA.x, tipB.y - tipA.y);
      const spread = Math.max(cellH * 1.5, gapLength * 0.5);
      const trunk = zigzag(tipA, tipB, spread, 4);
      const strands = [trunk, zigzag(tipA, tipB, spread * 0.7, 3)];
      const branches = [];
      for (let n = 1 + Math.floor(Math.random() * 2); n > 0; n--) {
        const from = trunk[2 + Math.floor(Math.random() * (trunk.length - 4))];
        const angle = (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.9) + (Math.random() < 0.5 ? 0 : Math.PI);
        const length = gapLength * (0.2 + Math.random() * 0.25);
        const to = { x: from.x + Math.cos(angle) * length * 1.5, y: from.y + Math.sin(angle) * length };
        branches.push(zigzag(from, to, length * 0.5, 2));
      }
      bolt = { strands, branches };
    }

    // Now and then a row glitches for a moment
    function updateGlitch() {
      if (!reducedMotion && t > glitchUntil && Math.random() < 0.01) {
        glitchRow = Math.floor(Math.random() * rows);
        glitchUntil = t + 0.25;
      }
      if (t > glitchUntil) glitchRow = -1;
    }

    // The closer the pointer gets to the gap between the fingertips, the stronger the spark;
    // touching it (or tapping on mobile) fires the bolt
    function updateTouch() {
      ambient += ((pointer.inside ? 0.7 : 1) - ambient) * 0.06;
      const gapDist = pointer.inside ? Math.hypot((pointer.x - gap.x) / 1.4, pointer.y - gap.y) : 9999;
      pull += (Math.max(0, 1 - gapDist / 260) - pull) * 0.12;

      const touching = gapDist < Math.max(40, cellH * 4.5) || t < tapUntil;
      updateSurge(wasTouching && !touching); // fires the moment the pointer lets go of the bolt
      wasTouching = touching;
      if (touching) {
        flash = 1;
        // Reshape ~8 times per second
        if (t > nextBoltAt) {
          newBolt();
          nextBoltAt = t + 0.08 + Math.random() * 0.06;
        }
      } else {
        flash *= 0.95; // fades out in a bit over half a second
        if (flash < 0.03) bolt = null;
      }
    }

    // How much the torch lights a cell: 1 under the pointer, 0 far away or with the pointer outside
    function torchLight(x, y, torchRadius) {
      if (!pointer.inside) return 0;
      const distance = Math.hypot((x - pointer.x) / 1.3, y - pointer.y);
      return Math.pow(Math.max(0, 1 - distance / torchRadius), 1.6);
    }

    // The cells of i that are one step closer to the fingertips (where a vein can come from)
    function closerNeighbours(i) {
      const c = i % cols, r = (i - c) / cols, options = [];
      NEIGHBOURS.forEach(([stepCol, stepRow]) => {
        const nextCol = c + stepCol, nextRow = r + stepRow;
        if (nextCol < 0 || nextRow < 0 || nextCol >= cols || nextRow >= rows) return;
        const next = nextRow * cols + nextCol;
        if (handDistance[next] === handDistance[i] - 1) options.push(next);
      });
      return options;
    }

    // A random cell to end a vein on. Far cells are more likely, so the veins reach the end of the arms.
    function randomVeinEnd() {
      const furthest = handDistance[handCells[handCells.length - 1]] || 1;
      for (let tries = 0; tries < 20; tries++) {
        const cell = handCells[Math.floor(Math.random() * handCells.length)];
        if (Math.random() < handDistance[cell] / furthest) return cell;
      }
      return handCells[handCells.length - 1];
    }

    // One vein: from its end it walks back to a fingertip, one step closer each time, choosing at random.
    // It stops when it meets a vein that is already there, so the veins join like the branches of a tree.
    function growVein(end, veins) {
      let cell = end;
      while (handDistance[cell] > 0 && !veins.has(cell)) {
        veins.add(cell);
        const options = closerNeighbours(cell);
        if (!options.length) return; // a dead end (cannot happen on a hand found from the fingertips, but be safe)
        const joined = options.find((option) => veins.has(option));
        cell = joined !== undefined && Math.random() < JOIN_CHANCE ? joined : options[Math.floor(Math.random() * options.length)];
      }
      veins.add(cell);
    }

    // One surge per release: new veins are traced from the whole hands and arms back to the fingertips,
    // and they light up from the fingertips outwards, a little faster at first
    function updateSurge(released) {
      if (released && !reducedMotion && handCells.length) {
        surgeStart = t;
        const veins = new Set();
        for (let n = 0; n < VEINS; n++) growVein(randomVeinEnd(), veins);
        veinCells = [...veins].sort((a, b) => handDistance[a] - handDistance[b]);
      }
      const progress = surgeStart < 0 ? 1 : (t - surgeStart) / SURGE_TIME;
      surgeFront = progress < 1 ? (1 - Math.pow(1 - progress, 1.6)) * surgeReach : -1;
      if (progress >= 1) surgeStart = -1;
      rayCharge.fill(0);
      if (surgeFront < 0) return;
      for (const cell of veinCells) {
        const behind = surgeFront - handDistance[cell];
        if (behind < 0) break; // the vein hasn't grown this far yet
        rayCharge[cell] = behind < 1.5 ? FRONT : Math.max(0, 1 - behind / VEIN_TAIL);
      }
    }

    // How strongly the veins light cell i: FRONT on a growing tip, fading to 0 along the trail, 0 elsewhere
    function surgeAt(i) {
      return rayCharge[i];
    }

    // Colour of a normal character: lavender where the surge runs, cream when bright or lit by the torch,
    // and greyer the darker it is
    function cellColor(brightness, torch, charge) {
      if (charge > 0.3) return colLight;
      if (brightness > 0.55 || torch > 0.5) return colHigh;
      if (brightness > 0.22) return colMid;
      return colLow;
    }

    // Paint one cell: a spark near the gap, a glitch character, the surge, or the photo's character
    function drawCell(c, r, light) {
      const x = c * cellW, y = r * cellH;
      const base = luminance[r * cols + c] || 0;
      const torch = torchLight(x, y, light.torchRadius);
      const charge = surgeAt(r * cols + c);
      const brightness = Math.min(1, base * (ambient + torch * 0.9 + flash * 0.3) + charge * 0.7);
      const rampIndex = Math.min(RAMP.length - 1, Math.floor(brightness * RAMP.length));
      const sparkDistance = Math.hypot((x - gap.x) / 1.6, y - gap.y);
      const spark = Math.max(0, 1 - sparkDistance / light.sparkRadius) * light.sparkStrength;

      if (spark > 0.15 && Math.random() < spark) {
        ctx.fillStyle = spark > 0.55 ? colHigh : colLight;
        fillBold(randomSpark(), x, y);
      } else if (r === glitchRow && rampIndex > 0) {
        ctx.fillStyle = colLight;
        ctx.fillText(randomSpark(), x, y);
      } else if (charge > 1.5 && Math.random() < 0.8) {
        // the crackling front of the surge: bolt characters instead of the photo's
        ctx.fillStyle = colLight;
        fillBold(BOLT_CHARS[Math.floor(Math.random() * BOLT_CHARS.length)], x, y);
      } else if (charge > 0.3 && rampIndex > 0) {
        ctx.fillStyle = colLight;
        fillBold(RAMP[rampIndex], x, y);
      } else if (rampIndex > 0) {
        ctx.fillStyle = cellColor(brightness, torch, charge);
        ctx.fillText(RAMP[rampIndex], x, y);
      }
    }

    // Drawn twice, half a pixel apart: a cheap bold so the bolt's characters stand out from the hands
    function fillBold(char, x, y) {
      ctx.fillText(char, x, y);
      ctx.fillText(char, x + 0.6, y);
    }

    // Paint the photo as characters, with the torch and the spark on top
    function drawGrid() {
      const beat = reducedMotion ? 0.6 : Math.pow(0.5 + 0.5 * Math.sin(t * (2.2 + pull * 6)), 3);
      // Values shared by every cell in this frame (worked out once, not 7000 times)
      const light = {
        torchRadius: Math.max(140, width * 0.13),
        sparkRadius: cellH * (flash > 0.5 ? 1.6 : 2.2 + pull * 1.6),
        sparkStrength: Math.max(beat, pull * 0.8) * (1 - flash * 0.9), // while the bolt is on, the spark steps aside
      };
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) drawCell(c, r, light);
      }
    }

    // On touch the whole band tints lavender for an instant
    function drawFlashTint() {
      if (flash <= 0.6) return;
      ctx.save();
      ctx.globalAlpha = (flash - 0.6) * 0.15;
      ctx.fillStyle = colLight;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    // One strand of the bolt as a real line: a wide lavender glow, then a thin bright core on top
    function strokeStrand(points, glowWidth, coreWidth) {
      ctx.beginPath();
      points.forEach((point, k) => (k ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y)));
      ctx.strokeStyle = colLight;
      ctx.lineWidth = glowWidth;
      ctx.shadowColor = colLight;
      ctx.shadowBlur = boltBlur;
      ctx.stroke();
      ctx.strokeStyle = colCore;
      ctx.lineWidth = coreWidth;
      ctx.shadowBlur = boltBlur * 0.4;
      ctx.stroke();
    }

    // A round glow where the bolt touches a fingertip
    function drawTipGlow(tip, radius) {
      const glow = ctx.createRadialGradient(tip.x, tip.y, 0, tip.x, tip.y, radius);
      glow.addColorStop(0, colTip);
      glow.addColorStop(0.35, colHalo);
      glow.addColorStop(1, colHaloClear);
      ctx.fillStyle = glow;
      ctx.fillRect(tip.x - radius, tip.y - radius, radius * 2, radius * 2);
    }

    // The bolt: glowing lines between the fingertips and a glow on each tip
    function drawBolt() {
      const flicker = 0.75 + 0.25 * Math.sin(t * 40);
      ctx.save();
      ctx.lineJoin = "round"; ctx.lineCap = "round";
      ctx.globalAlpha = flash * flicker * 0.45;
      bolt.branches.forEach((branch) => strokeStrand(branch, 1.5, 0.6));
      ctx.globalAlpha = flash * flicker;
      strokeStrand(bolt.strands[0], 3, 1.2);
      ctx.globalAlpha = flash * flicker * 0.55;
      strokeStrand(bolt.strands[1], 2, 0.8);

      // Sized to the gap too: on a phone the gap is tiny and a big glow would hide the bolt
      const tipGlow = Math.min(cellH * 2.2, Math.hypot(tipB.x - tipA.x, tipB.y - tipA.y) * 0.4);
      ctx.shadowBlur = 0;
      ctx.globalAlpha = flash * flicker;
      drawTipGlow(tipA, tipGlow);
      drawTipGlow(tipB, tipGlow);
      ctx.restore();
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);
      updateGlitch();
      updateTouch();
      drawGrid();
      drawFlashTint();
      if (bolt) drawBolt();
    }

    let tick = 0;
    function loop() {
      t += 0.018;
      if (tick++ % 2 === 0) draw(); // ~30 fps is enough for the effect and halves the work
      frame = onScreen ? requestAnimationFrame(loop) : 0;
    }
    const redraw = () => { resize(); draw(); };

    redraw();
    photo.addEventListener("load", () => { sample(); draw(); });
    document.fonts?.ready.then(redraw);
    // Wait until the window stops changing size: reading the photo's pixels is slow to repeat on every event
    let resizeTimer;
    addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(redraw, 150);
    });
    const band = canvas.parentElement;
    band.addEventListener("pointermove", (event) => {
      const rect = canvas.getBoundingClientRect();
      Object.assign(pointer, { x: event.clientX - rect.left, y: event.clientY - rect.top, inside: true });
      if (reducedMotion) draw();
    });
    band.addEventListener("pointerdown", (event) => { if (event.pointerType !== "mouse") tapUntil = t + 60 * 0.018; }); // a tap: ~1 s of bolt
    band.addEventListener("pointerleave", () => {
      Object.assign(pointer, OFF, { inside: false });
      if (reducedMotion) draw();
    });
    if (reducedMotion) return;
    // Only animate while the band is on screen
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen && !frame) frame = requestAnimationFrame(loop);
    }).observe(canvas);
    frame = requestAnimationFrame(loop);
  }

  /* ---------- Wake the Render APIs: on the free plan they sleep and take up to a minute to start,
     so ping them as soon as the page opens. The badge shows how it goes. ---------- */
  function wakeRenderApis() {
    $$("[data-wake-url]").forEach((project) => {
      const badge = $(".panel-badge", project);
      const setBadge = (text, waking) => {
        if (!badge) return;
        badge.textContent = text;
        badge.classList.toggle("is-waking", waking);
      };
      setBadge("Despertando…", true);
      // no-cors: the status can't be read, only that the server answered (which is what waking it needs)
      fetch(project.dataset.wakeUrl, { mode: "no-cors", cache: "no-store" })
        .then(() => setBadge("Despierta", false), () => setBadge("Dormida: tarda un minuto", true));
    });
  }

  /* ---------- Timeline: the row in the middle of the screen lights up ---------- */
  function setupTimeline() {
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => entry.target.classList.toggle("is-active", entry.isIntersecting)),
      { rootMargin: "-35% 0px -35% 0px" });
    $$(".timeline-item").forEach((item) => (reducedMotion ? item.classList.add("is-active") : observer.observe(item)));
  }

  /* ---------- Scroll progress: a lightning bolt along the top edge, in the text colour ----------
     It grows with the scroll. Its shape is random points joined by straight lines that drift
     smoothly over time, so it keeps changing without jumping. Scrolling makes it change faster. */
  function setupProgressBolt() {
    const canvas = $(".progress");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const HEIGHT = 16, MIDDLE = 7;
    let width = 0, tip = 0, time = 0, flash = 0, lastFrame = performance.now();
    let ink, inkClear; // white on the dark theme, black on the light one
    const readColors = () => { [ink, inkClear] = ["--text", "--text-clear"].map(cssVar); };
    readColors();
    document.addEventListener("themechange", readColors);

    function resize() {
      const dpr = Math.min(devicePixelRatio || 1, 3);
      width = canvas.clientWidth;
      canvas.width = width * dpr;
      canvas.height = HEIGHT * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function scrollProgress() {
      const max = document.documentElement.scrollHeight - innerHeight;
      return max > 0 ? Math.min(1, scrollY / max) : 0;
    }

    // A "random" number between -1 and 1, always the same for the same point and moment
    function fixedRandom(point, moment) {
      const n = Math.sin(point * 127.1 + moment * 311.7) * 43758.5453;
      return (n - Math.floor(n)) * 2 - 1;
    }

    // Height of a zigzag at x: straight lines between random points, blended from one moment to the next
    function zigzag(x, spacing, speed) {
      const point = Math.floor(x / spacing), along = x / spacing - point;
      const moments = time * speed, moment = Math.floor(moments), blend = smooth(moments - moment);
      const now = mix(fixedRandom(point, moment), fixedRandom(point + 1, moment), along);
      const next = mix(fixedRandom(point, moment + 1), fixedRandom(point + 1, moment + 1), along);
      return mix(now, next, blend);
    }
    const mix = (a, b, amount) => a + (b - a) * amount; // amount 0 gives a, 1 gives b
    const smooth = (amount) => amount * amount * (3 - 2 * amount);

    const between = (min, max) => min + Math.random() * (max - min);

    // Long bends + short sharp kinks + a fast crackle; calmer at the tail, wilder near the tip
    function boltY(x) {
      const kinks = zigzag(x, 40, 0.5) * 2.2 + zigzag(x, 11, 1.2) * 1.6 + zigzag(x, 4, 6) * 0.7;
      const nearTip = x / tip;
      return MIDDLE + kinks * (0.7 + nearTip * nearTip * 0.5);
    }

    // Draws the path three times (soft glow, body, bright core); `glow` makes it flicker
    let glow = 1;
    function strokeGlowing(strength) {
      const strokes = [[2, 8, 0.3], [0.9, 3, 0.85], [0.5, 0, 1]];
      for (const [lineWidth, blur, opacity] of strokes) {
        ctx.lineWidth = lineWidth;
        ctx.shadowBlur = blur * glow;
        ctx.globalAlpha = Math.min(1, opacity * strength * glow + flash);
        ctx.stroke();
      }
    }

    // Forks: short branches that shoot forward from random spots and die out within a second
    const FORK_LIFE = 0.7, FORK_GROW = 0.08;
    let forks = [], clock = 0, nextFork = 0, nextStrike = 0;

    function addFork(x, slope) {
      forks.push({ x, slope, length: between(8, 22), seed: Math.random() * 1000, born: clock });
    }

    function addRandomFork() {
      const x = between(Math.max(0, tip - 260), tip - 6); // somewhere along the visible bolt
      const down = Math.random() < 0.7;                   // more room below the bolt than above
      const slope = down ? between(0.3, 0.8) : between(-0.6, -0.25);
      addFork(x, slope);
      if (Math.random() < 0.35) addFork(x, slope * between(0.3, 0.6)); // sometimes splits in two
    }

    function drawFork(fork) {
      const age = clock - fork.born;
      const grown = Math.min(1, age / FORK_GROW);
      const opacity = age < FORK_GROW ? grown : 1 - (age - FORK_GROW) / (FORK_LIFE - FORK_GROW);
      const startY = boltY(fork.x);

      ctx.beginPath();
      ctx.moveTo(fork.x, startY);
      for (let s = 2.5; s <= fork.length * grown; s += 2.5) {
        const kink = zigzag(s + fork.seed, 3, 5) * 1.6; // sharp and always moving
        const y = startY + fork.slope * s + kink;
        if (y < 1 || y > HEIGHT - 1) break; // ends at the edge of the bar instead of running along it
        ctx.lineTo(fork.x + s, y);          // shoots forward
      }
      strokeGlowing(opacity * 0.9);
    }

    function updateForks(seconds, scrolling) {
      clock += seconds;
      forks = forks.filter((fork) => clock - fork.born < FORK_LIFE && fork.x < tip);

      // A new fork every now and then, more of them while scrolling
      nextFork -= seconds;
      if (nextFork <= 0 && tip > 40) {
        addRandomFork();
        nextFork = between(0.15, 0.5) / (1 + scrolling);
      }

      // Every second or so the bolt "strikes": a bright flicker and a burst of forks
      nextStrike -= seconds;
      if (nextStrike <= 0 && tip > 40) {
        glow = 1.8;
        for (let i = 0; i < 3; i++) addRandomFork();
        nextStrike = between(0.6, 1.8);
      }
      glow += (between(0.75, 1.05) - glow) * 0.3; // settles back into a light flicker
    }

    function draw() {
      ctx.clearRect(0, 0, width, HEIGHT);
      if (tip < 20) return;

      // Fades in from the left so the bolt seems to travel towards the tip
      const fade = ctx.createLinearGradient(0, 0, tip, 0);
      fade.addColorStop(0, inkClear);
      fade.addColorStop(Math.max(0, 1 - 320 / tip), ink);
      ctx.strokeStyle = fade;
      ctx.shadowColor = ink;
      ctx.lineJoin = "round";

      ctx.beginPath();
      for (let x = 0; x < tip; x += 2) ctx.lineTo(x, boltY(x));
      ctx.lineTo(tip, boltY(tip));
      strokeGlowing(1);

      ctx.strokeStyle = ink;
      forks.forEach(drawFork);
    }

    function frame(now) {
      const seconds = Math.min(0.05, (now - lastFrame) / 1000);
      lastFrame = now;

      const target = scrollProgress() * width;
      const scrolled = Math.abs(target - tip);
      tip += (target - tip) * Math.min(1, seconds * 10);   // follow the scroll smoothly
      time += seconds * 1.2 + Math.min(0.15, scrolled * 0.002); // scrolling speeds it up
      updateForks(seconds, Math.min(3, scrolled * 0.05));

      if (scrollProgress() > 0.995 && flash === 0) flash = 1; // flash once at the bottom
      if (scrollProgress() < 0.98) flash = 0;
      else flash *= 0.95;

      draw();
      requestAnimationFrame(frame);
    }

    addEventListener("resize", resize);
    resize();
    if (reducedMotion) {
      // Still bolt that only follows the scroll
      const still = () => { tip = scrollProgress() * width; draw(); };
      addEventListener("scroll", still, { passive: true });
      still();
      return;
    }
    requestAnimationFrame(frame);
  }

  /* ---------- Portrait torches: hero photo and the About card (work without GSAP too) ---------- */
  function setupHeroLight() {
    if (!finePointer) return;
    const torch = (area, light, xVar, yVar) => area?.addEventListener("pointermove", (event) => {
      const rect = light.getBoundingClientRect();
      light.style.setProperty(xVar, `${((event.clientX - rect.left) / rect.width) * 100}%`);
      light.style.setProperty(yVar, `${((event.clientY - rect.top) / rect.height) * 100}%`);
    });
    const heroLight = $(".photo-light"), cardLight = $(".dossier-photo-lit");
    if (heroLight) torch($(".hero"), heroLight, "--mx", "--my");
    if (cardLight) torch($(".dossier"), cardLight, "--px", "--py");
  }

  /* ================= GSAP animations ================= */
  function setupAnimations() {
    gsap.registerPlugin(ScrollTrigger);
    // Fonts, images and the GitHub activity card change the page height after load:
    // recompute the trigger positions whenever it changes (at most once per frame)
    let refreshPending = false;
    new ResizeObserver(() => {
      if (refreshPending) return;
      refreshPending = true;
      requestAnimationFrame(() => { ScrollTrigger.refresh(); refreshPending = false; });
    }).observe(document.body);

    setupSmoothScroll();
    animateHero();
    animateHeadings();
    animateAbout();
    animateProjects();
    animateProfile();
    animateFooterSections();
    setupScreenshotTours();
    if (finePointer) {
      $$(".pill").forEach(magnetic);
      $$(".card").forEach((card) => tilt(card, card, 10, 10));
    }
  }

  // Long screenshots (data-tour): the page stops at each section instead of sliding in one go.
  // With a mouse it plays on hover. Touch screens have no hover (a tap fires pointerenter and
  // pointerleave together), so there it plays while the screenshot is on screen.
  // data-tour lists where each section starts, as a fraction of the image height (1 = the bottom).
  function setupScreenshotTours() {
    // Times in seconds
    const FIRST_WAIT = 0.3;  // short, so the hover feels responsive
    const PAUSE = 1.4;       // time stopped at each section
    const MOVE = 0.9;        // time to slide to the next section
    const BACK_TO_TOP = 1.2;

    $$(".panel-shot img[data-tour]").forEach((image) => {
      const project = image.closest(".project");
      const stops = image.dataset.tour.split(" ").map(Number);
      let tour;
      gsap.set(image, { y: 0 }); // inline transform, so the CSS hover slide doesn't kick in
      image.classList.add("has-tour");

      const play = () => {
        tour?.kill();
        // Measured now, not at setup: the image is lazy-loaded and the panel changes size with the window
        const maxShift = Math.max(0, image.offsetHeight - image.parentElement.clientHeight);
        // In a short panel the last sections can't scroll any further: they all end up at maxShift, keep one
        const shifts = [...new Set(stops.map((stop) => Math.round(Math.min(stop * image.offsetHeight, maxShift))))];
        tour = gsap.timeline();
        shifts.forEach((shift, index) => {
          const wait = index === 0 ? FIRST_WAIT : PAUSE;
          tour.to(image, { y: -shift, duration: MOVE, ease: "power2.inOut" }, `+=${wait}`);
        });
      };

      const rewind = () => {
        tour?.kill();
        tour = gsap.to(image, { y: 0, duration: BACK_TO_TOP, ease: "power2.inOut" });
      };

      if (finePointer) {
        project.addEventListener("pointerenter", play);
        project.addEventListener("pointerleave", rewind);
      } else {
        // Active while the screenshot is in the middle part of the screen
        ScrollTrigger.create({
          trigger: image.parentElement,
          start: "top 75%",
          end: "bottom 25%",
          onToggle: (trigger) => (trigger.isActive ? play() : rewind()),
        });
      }
    });
  }

  // Returns a function that glides `property` of `element` to each value it's given
  function follow(element, property, duration = 0.5) {
    return gsap.quickTo(element, property, { duration, ease: "power3.out" });
  }

  // Rotates `target` in 3D towards the pointer while it moves over `area`
  function tilt(area, target, degrees, lift) {
    const rotateX = follow(target, "rotationX"), rotateY = follow(target, "rotationY"), moveY = follow(target, "y");
    area.addEventListener("pointermove", (event) => {
      const rect = target.getBoundingClientRect();
      rotateY(((event.clientX - rect.left) / rect.width - 0.5) * degrees);
      rotateX(-((event.clientY - rect.top) / rect.height - 0.5) * degrees);
      moveY(-lift);
    });
    area.addEventListener("pointerleave", () => { rotateX(0); rotateY(0); moveY(0); });
  }

  // Button drifts a little towards the pointer and springs back on leave
  function magnetic(button) {
    const moveX = follow(button, "x"), moveY = follow(button, "y");
    button.addEventListener("pointermove", (event) => {
      const rect = button.getBoundingClientRect();
      moveX((event.clientX - rect.left - rect.width / 2) * 0.3);
      moveY((event.clientY - rect.top - rect.height / 2) * 0.4);
    });
    button.addEventListener("pointerleave", () => { moveX(0); moveY(0); });
  }

  // Letters near the pointer rise; `boxes` are measured, `letters` are moved
  function letterWave(area, boxes, letters, { reach, rise, stretch = 0, duration }) {
    const moveYs = letters.map((letter) => follow(letter, "y", duration));
    const stretches = stretch ? letters.map((letter) => follow(letter, "scaleY", duration)) : [];
    area.addEventListener("pointermove", (event) => {
      boxes.map((box) => box.getBoundingClientRect()).forEach((rect, i) => {
        const strength = Math.max(0, 1 - Math.abs(event.clientX - (rect.left + rect.width / 2)) / reach);
        moveYs[i](-strength * rise * rect.height);
        if (stretch) stretches[i](1 + strength * stretch);
      });
    });
    area.addEventListener("pointerleave", () => { moveYs.forEach((move) => move(0)); stretches.forEach((move) => move(1)); });
  }

  function setupSmoothScroll() {
    if (!window.Lenis) return;
    const lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    scrollToEl = (el) => lenis.scrollTo(el, { duration: 1.4, offset: -120 });
    $$('a[href^="#"]').forEach((link) => link.addEventListener("click", (event) => {
      const id = link.getAttribute("href");
      const target = id === "#inicio" ? 0 : $(id);
      if (target === null) return;
      event.preventDefault();
      lenis.scrollTo(target, { duration: 1.4 });
      if (target !== 0) { target.setAttribute("tabindex", "-1"); target.focus({ preventScroll: true }); }
    }));
  }

  function animateHero() {
    const letters = $$(".letter"), inners = $$(".letter-inner");
    gsap.timeline({ defaults: { ease: "expo.out" } })
      .from(".hero-photo-inner", { opacity: 0, scale: 1.18, duration: 2, ease: "power3.out" }, 0)
      .fromTo(".photo-light", { "--light-radius": "0px" }, { "--light-radius": "220px", duration: 1.6, ease: "power2.out" }, 0.5)
      .from(inners, { yPercent: 110, rotate: 6, duration: 1.3, stagger: 0.06 }, 0.2)
      .from(".hero-row i", { scaleX: 0, duration: 1.2, stagger: 0.12 }, 0.8)
      .from(".hero-row p", { yPercent: 60, opacity: 0, duration: 0.9, stagger: 0.08 }, 0.8)
      .from(".hero-footer > *", { y: 20, opacity: 0, duration: 0.8, stagger: 0.1, ease: "power3.out" }, 1)
      .from(".navbar > *", { opacity: 0, duration: 0.8, stagger: 0.06, ease: "power2.out" }, 1.1);

    // On scroll the photo sinks and fades, and the letters scatter
    const exit = { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.6 };
    gsap.set(".hero-photo", { x: 0, xPercent: -50 });
    gsap.to(".hero-photo", { yPercent: 18, scale: 0.9, opacity: 0.35, ease: "none", scrollTrigger: exit });
    letters.forEach((letter, i) => gsap.to(letter, { x: (i - 2) * 60, yPercent: [-22, 14, -8, 18, -14][i], rotate: (i - 2) * 3, ease: "none", scrollTrigger: exit }));
    gsap.to(".hero-row, .hero-footer", { y: -60, opacity: 0, ease: "none", scrollTrigger: { ...exit, end: "60% top" } });

    if (!finePointer) return;
    const hero = $(".hero");
    const photoX = follow(".hero-photo-inner", "x", 1.2), photoY = follow(".hero-photo-inner", "y", 1.2), nameX = follow(".hero-name", "x", 1);
    // Parallax: the photo moves against the pointer and the name with it
    hero.addEventListener("pointermove", (event) => {
      const fromCenterX = event.clientX / innerWidth - 0.5, fromCenterY = event.clientY / innerHeight - 0.5;
      photoX(fromCenterX * -30); photoY(fromCenterY * -20); nameX(fromCenterX * 18);
    });
    hero.addEventListener("pointerleave", () => { photoX(0); photoY(0); nameX(0); });
    letterWave(hero, letters, inners, { reach: 320, rise: 0.06, stretch: 0.05, duration: 0.6 });
  }

  // Serif headings rise word by word; intro paragraphs fade up
  function animateHeadings() {
    $$("h2.serif").forEach((heading) => {
      const text = heading.textContent.trim();
      heading.setAttribute("aria-label", text);
      const words = text.split(/\s+/).map((word) => {
        const inner = document.createElement("span");
        inner.textContent = word;
        const outer = document.createElement("span");
        outer.className = "word";
        outer.setAttribute("aria-hidden", "true");
        outer.append(inner);
        return outer;
      });
      heading.replaceChildren(...words.flatMap((word, i) => (i ? [" ", word] : [word]))); // a space between words
      gsap.from($$(".word > span", heading), { yPercent: 110, duration: 1.1, stagger: 0.05, ease: "expo.out", scrollTrigger: { trigger: heading, start: "top 85%" } });
    });
    $$(".about-text, .section-header p, .timeline-aside p, .profile-text p").forEach((paragraph) => {
      gsap.from(paragraph, { opacity: 0, y: 24, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: paragraph, start: "top 88%" } });
    });
  }

  function animateAbout() {
    gsap.from(".card", {
      y: 80, opacity: 0, rotation: (i) => [-5, 0, 5][i], duration: 1.2, stagger: 0.12, ease: "expo.out",
      scrollTrigger: { trigger: ".bento", start: "top 82%" },
    });
    gsap.from(".months li, .card-stats div, .tech-group, .card-list li", {
      opacity: 0, x: -14, duration: 0.6, stagger: 0.05, ease: "power2.out",
      scrollTrigger: { trigger: ".bento", start: "top 75%" },
    });
    gsap.from(".split-bar span", { scaleX: 0, duration: 1, stagger: 0.12, ease: "expo.out", scrollTrigger: { trigger: ".split", start: "top 85%" } });
    // Numbers count up from zero when they appear
    $$("[data-count]").forEach((number) => {
      const counter = { value: 0 };
      ScrollTrigger.create({
        trigger: number, start: "top 90%", once: true,
        onEnter: () => gsap.to(counter, {
          value: Number(number.dataset.count), duration: 1.4, ease: "power2.out",
          onUpdate: () => (number.textContent = Math.round(counter.value)),
          onComplete: () => (number.textContent = number.dataset.count),
        }),
      });
    });
  }

  function animateProjects() {
    ScrollTrigger.batch(".project", {
      start: "top 88%", once: true,
      onEnter: (batch) => {
        // fromTo, not from(): from() would take a half-faded value (mid filter change) as the end state
        gsap.fromTo(batch, { opacity: 0, y: 70 }, { opacity: 1, y: 0, duration: 1, stagger: 0.08, ease: "expo.out", overwrite: "auto", clearProps: "opacity,transform" });
        batch.forEach((project, i) => {
          const lines = $$(".code-line", project);
          if (lines.length) gsap.from(lines, { opacity: 0, x: -10, duration: 0.5, stagger: 0.045, delay: 0.25 + i * 0.08, ease: "power2.out" });
        });
      },
    });
    if (!finePointer) return;
    projects.forEach((project) => {
      tilt(project, $(".panel", project), 8, 6);
      // The highlight steps through the code lines like a debugger
      const scan = $(".line-scan", project), lines = $$(".code-line", project);
      if (!scan || !lines.length) return;
      let steps;
      project.addEventListener("pointerenter", () => {
        const lineHeight = lines[0].offsetHeight;
        steps?.kill();
        // Jump to each line and wait a moment on it (the empty tween is the pause), forever
        steps = gsap.timeline({ repeat: -1 });
        lines.forEach((_, i) => steps.to(scan, { y: i * lineHeight, duration: 0.18, ease: "power2.out" }).to({}, { duration: 0.35 }));
      });
      project.addEventListener("pointerleave", () => { steps?.kill(); gsap.to(scan, { y: 0, duration: 0.2 }); });
    });
  }

  // About me: the card swings in while a scan line reveals it, the portrait develops like a photo,
  // the education rail draws itself and the barcode prints last
  function animateProfile() {
    gsap.from(".profile-lead", { opacity: 0, y: 30, duration: 1, ease: "power3.out", scrollTrigger: { trigger: ".profile-lead", start: "top 88%" } });
    gsap.from(".traits li", { opacity: 0, y: 24, duration: 0.8, stagger: 0.12, ease: "power3.out", scrollTrigger: { trigger: ".traits", start: "top 90%" } });

    const dossier = $(".dossier");
    if (!dossier) return;
    gsap.set(dossier, { transformPerspective: 1200, transformOrigin: "50% 100%" });
    gsap.timeline({ defaults: { ease: "power3.out" }, scrollTrigger: { trigger: dossier, start: "top 78%" } })
      .from(dossier, { rotationX: 28, y: 80, opacity: 0, duration: 1.2, ease: "expo.out" })
      .fromTo(dossier, { clipPath: "inset(0 0 100% 0 round 20px)" }, { clipPath: "inset(0 0 0% 0 round 20px)", duration: 1.1, ease: "power2.inOut", clearProps: "clipPath" }, 0)
      .fromTo(".dossier-scan", { top: "0%", opacity: 1 }, { top: "100%", duration: 1.1, ease: "power2.inOut" }, 0)
      .to(".dossier-scan", { opacity: 0, duration: 0.3 })
      .from(".dossier-photo img", { filter: "grayscale(1) brightness(0) contrast(1.15)", duration: 1.6, ease: "power2.inOut", clearProps: "filter" }, 0.4)
      .from(".dossier-id > div:last-child > *", { opacity: 0, x: 16, duration: 0.6, stagger: 0.1 }, 0.5)
      .from(".dossier-meta > div", { opacity: 0, y: 12, duration: 0.5, stagger: 0.08 }, 0.8)
      .fromTo(".dossier-timeline", { "--rail": 0 }, { "--rail": 1, duration: 1.1, ease: "power2.inOut" }, 0.9)
      .from(".dossier-timeline li", { opacity: 0, x: -14, duration: 0.6, stagger: 0.3 }, 0.95)
      .from(".dossier-langs li", { opacity: 0, y: 10, duration: 0.5, stagger: 0.08 }, 1.6)
      .from(".barcode", { scaleX: 0, duration: 0.8, ease: "steps(14)" }, 1.8)
      .from(".dossier-foot > span:last-child", { opacity: 0, duration: 0.4 }, 2.2);

    if (finePointer) tilt(dossier, dossier, 5, 4);
  }

  function animateFooterSections() {
    gsap.from(".tools > *", { opacity: 0, y: 12, duration: 0.6, stagger: 0.03, ease: "power2.out", scrollTrigger: { trigger: ".tools", start: "top 80%" } });
    gsap.from(".contact-inner", { scale: 0.9, opacity: 0.3, ease: "none", scrollTrigger: { trigger: ".contact", start: "top bottom", end: "top 30%", scrub: true } });
    const contactLetters = $$(".contact-title span");
    gsap.from(contactLetters, { yPercent: 100, opacity: 0, duration: 1, stagger: 0.04, ease: "expo.out", scrollTrigger: { trigger: ".contact-title", start: "top 85%" } });
    if (finePointer) letterWave($(".contact-title"), contactLetters, contactLetters, { reach: 200, rise: 0.12, duration: 0.5 });
    gsap.from(".footer-name span", { yPercent: 100, duration: 1.2, stagger: 0.06, ease: "expo.out", scrollTrigger: { trigger: ".footer-name", start: "top 95%" } });
  }

  /* ---------- Git branch timeline (left gutter, wide screens only) ---------- */
  function setupGitBranch() {
    const branch = $(".git-branch");
    if (!branch) return;

    const nodesEl = $(".git-nodes", branch);

    // Static commit data — all strings are ours, never from the API or the user
    const COMMITS = [
      { sel: ".project.full.has-demo",               hash: "9db462b", msg: "feat: furniro",   mod: ""        },
      { sel: ".project.wide.has-demo",               hash: "b951268", msg: "feat: rastro",    mod: ""        },
      { sel: '[data-wake-url*="fitval"]',            hash: "a3f8c01", msg: "feat: fitval",    mod: ""        },
      { sel: "#sobre-mi",                            hash: "e7d4b21", msg: "feat: portfolio", mod: ""        },
      { sel: "#recorrido",                           hash: "5c0e9a4", msg: "docs: recorrido", mod: ""        },
      { sel: 'section[aria-labelledby="stack-title"]', hash: "2f81d6e", msg: "chore: stack",  mod: ""        },
      { sel: "#contacto",                            hash: null,      msg: "✉ hablamos",      mod: "contact" },
    ].filter(({ sel }) => $(sel));

    // Helper: build one node with createElement (no innerHTML on dynamic data)
    function makeNode(hash, msg, mod) {
      const node = document.createElement("div");
      node.className = `git-node${mod ? ` git-node--${mod}` : ""}`;
      const dot = document.createElement("div");
      dot.className = "git-dot";
      const label = document.createElement("div");
      label.className = "git-label";
      if (hash) {
        const hashEl = document.createElement("span");
        hashEl.className = "git-hash";
        hashEl.textContent = hash; // static — safe
        label.append(hashEl);
      }
      if (msg) {
        const msgEl = document.createElement("span");
        msgEl.className = "git-msg";
        msgEl.textContent = msg; // static — safe
        label.append(msgEl);
      }
      node.append(dot, label);
      return node;
    }

    // HEAD label (always visible at the top, not scroll-tracked)
    const headLabel = document.createElement("div");
    headLabel.className = "git-head-label";
    const headRef = document.createElement("span");
    headRef.className = "git-head-ref";
    headRef.textContent = "HEAD";
    const headBranch = document.createElement("span");
    headBranch.className = "git-head-branch";
    headBranch.textContent = "→ main";
    headLabel.append(headRef, headBranch);
    branch.append(headLabel);

    // HEAD commit node (diamond ◆) pinned near the top — no label (headLabel covers it)
    const headNode = makeNode(null, null, "head");
    headNode.style.top = "0%"; // where the spark starts
    nodesEl.append(headNode);

    // Commit nodes mapped to page sections
    const commits = COMMITS.map(({ sel, hash, msg, mod }) => {
      const node = makeNode(hash, msg, mod);
      nodesEl.append(node);
      return { target: $(sel), node, at: 0 };
    });

    // A section counts as reached when its top passes this line of the viewport (65 % down)
    const MARKER = 0.65;
    const FADE_OUT = 0.3; // how long the fade-out lasts, in screen heights
    let startY = 0; // scroll where the branch starts: the ASCII hands have just left the screen
    let endY = 1;   // scroll where the branch reaches "✉ hablamos" and starts fading out

    // Measure the page once (not on every frame): where the branch starts and ends,
    // and the point of the branch (0..1) where each commit sits.
    function measure() {
      const pageY = (el) => el.getBoundingClientRect().top + window.scrollY;
      const reachedAt = (el) => pageY(el) - window.innerHeight * MARKER;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const hands = $(".ascii-band");
      const contact = $("#contacto");

      startY = hands ? pageY(hands) + hands.offsetHeight : 0;
      // FADE_OUT before the contact block comes up from the bottom, so its colour never covers the branch
      const contactY = contact ? pageY(contact) - window.innerHeight * (1 + FADE_OUT) : maxScroll;
      endY = Math.max(startY + 1, Math.min(maxScroll, contactY));

      commits.forEach((commit) => {
        // A project hidden by the filter has no box: its dot hides too
        commit.node.hidden = commit.target.offsetParent === null;
        commit.at = clamp01((reachedAt(commit.target) - startY) / (endY - startY));
        commit.node.style.top = `${commit.at * 100}%`;
      });
      update();
    }

    // Spark, fill and dots all read the same progress, so the spark touches a dot as it lights up
    function update() {
      const progress = clamp01((window.scrollY - startY) / (endY - startY));
      // Fades in after the hands; fades out at the end, finishing just as the contact section peeks in
      const fadeIn  = clamp01((window.scrollY - startY) / (window.innerHeight * 0.25));
      const fadeOut = clamp01((window.scrollY - endY) / (window.innerHeight * FADE_OUT));
      branch.style.setProperty("--branch-alpha", String(fadeIn * (1 - fadeOut)));
      branch.style.setProperty("--branch-progress", String(progress));

      // The last commit passed is the section being read: it stays active with its label
      let current = -1;
      commits.forEach((commit, i) => { if (!commit.node.hidden && progress >= commit.at) current = i; });
      commits.forEach(({ node, at }, i) => {
        node.classList.toggle("is-active", i === current);
        node.classList.toggle("is-reached", i !== current && progress >= at);
      });
      headNode.classList.toggle("is-active", current === -1);
      headNode.classList.toggle("is-reached", current !== -1);
    }

    function clamp01(value) {
      return Math.min(1, Math.max(0, value));
    }

    let framePending = false;
    window.addEventListener("scroll", () => {
      if (framePending) return;
      framePending = true;
      requestAnimationFrame(() => { update(); framePending = false; });
    }, { passive: true });

    // Fonts, images and the project filter change the page height: measure again when that happens
    new ResizeObserver(measure).observe(document.body);
    window.addEventListener("resize", measure, { passive: true });
  }
})();
