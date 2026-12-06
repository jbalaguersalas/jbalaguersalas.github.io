// Shema's portfolio. Without GSAP, or with reduced motion, everything still renders, just static.
(() => {
  const root = document.documentElement;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const animate = typeof window.gsap !== "undefined" && !reducedMotion;
  const styles = getComputedStyle(root);
  const cssVar = (name) => styles.getPropertyValue(name).trim();
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

  const EMAIL = "paysecuredev@protonmail.com";
  const GITHUB_USER = "jbalaguersalas";
  const NEW_TAB_NOTE = '<span class="sr-only"> (se abre en otra pestaña)</span>';

  const projects = $$(".project");
  const filters = $$(".filter");
  const isVisible = (project) => !project.classList.contains("is-hidden");
  const tagsOf = (project) => project.dataset.tags.split(" ");

  // Scrolls an element into view; swapped for Lenis' smooth version when it loads
  let scrollToEl = (el) => el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "center" });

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
    const label = (i) => { const m = monthName.format(new Date(2026, 8 + i)).slice(0, 3); return m[0].toUpperCase() + m.slice(1); };
    const items = Array.from({ length: done }, (_, i) => `<li class="done"><span>${label(i)}</span></li>`);
    list.innerHTML = [...items, '<li class="current"><span>Ahora</span></li>'].join("");
    list.style.gridTemplateColumns = `repeat(${done + 1}, minmax(0, 1fr))`;
  }

  /* ---------- Copy email ---------- */
  function setupCopyEmail() {
    const button = $("#copy-email"), notice = $("#notice");
    if (!button) return;
    let reset;
    button.addEventListener("click", async () => {
      clearTimeout(reset);
      try {
        await navigator.clipboard.writeText(EMAIL);
        notice.textContent = "Correo copiado.";
        button.textContent = "Copiado";
      } catch {
        notice.textContent = `No he podido copiarlo. El correo es ${EMAIL}`;
      }
      reset = setTimeout(() => { notice.textContent = ""; button.textContent = "Copiar correo"; }, 2500);
    });
  }

  /* ---------- Code panels: one span per line, plus the line-scan highlight ---------- */
  function setupCodePanels() {
    $$(".panel pre").forEach((pre) => {
      pre.innerHTML = pre.innerHTML.split("\n").map((line) => `<span class="code-line">${line || " "}</span>`).join("");
      pre.insertAdjacentHTML("afterbegin", '<span class="line-scan"></span>');
    });
    // Links that open a new tab say so to screen readers
    $$('a[target="_blank"]').forEach((a) => a.insertAdjacentHTML("beforeend", NEW_TAB_NOTE));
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
      if (count) count.textContent = tag === "all" ? projects.length : projects.filter((p) => tagsOf(p).includes(tag)).length;
    });

    const applyFilter = (tag) => {
      projects.forEach((p) => p.classList.toggle("is-hidden", tag !== "all" && !tagsOf(p).includes(tag)));
      // A group left without projects hides its title too
      gridTitles.forEach((title) => {
        const grid = title.nextElementSibling;
        title.classList.toggle("is-empty", !!grid && !$$(".project:not(.is-hidden)", grid).length);
      });
    };

    // Cross-fade: visible cards fade out, the filter applies, the new set rises in.
    // (Moving cards between positions made them overlap mid-way; a fade never does.)
    let transition = null;
    filters.forEach((button) => button.addEventListener("click", () => {
      filters.forEach((b) => {
        b.classList.toggle("is-active", b === button);
        b.setAttribute("aria-pressed", String(b === button));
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
      return $$(".chips span", project).some((s) => s.textContent.trim().toLowerCase() === name) || tagsOf(project).includes(name);
    };
    let timer;
    const clearHighlight = () => {
      clearTimeout(timer);
      projects.forEach((p) => p.classList.remove("is-highlighted", "is-dimmed"));
    };

    $$(".tech").forEach((chip) => {
      const tech = chip.textContent.trim();
      const count = projects.filter((p) => uses(p, tech)).length;
      if (!count) { // nothing to show: becomes plain text
        const span = document.createElement("span");
        span.className = "tech"; span.textContent = tech;
        return chip.replaceWith(span);
      }
      chip.dataset.n = count;
      chip.insertAdjacentHTML("beforeend", `<sup aria-hidden="true">${count}</sup>`);
      const whatToSee = count === 1 ? "el proyecto que la usa" : `los ${count} proyectos que la usan`;
      chip.setAttribute("aria-label", `${tech}: ver ${whatToSee}`);
      chip.addEventListener("click", () => {
        const all = $('.filter[data-filter="all"]');
        if (all && !all.classList.contains("is-active")) all.click();
        clearHighlight();
        projects.forEach((p) => p.classList.add(uses(p, tech) ? "is-highlighted" : "is-dimmed"));
        scrollToEl(projects.find((p) => p.classList.contains("is-highlighted")));
        timer = setTimeout(clearHighlight, 5000);
      });
    });
    filters.forEach((f) => f.addEventListener("click", clearHighlight));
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

    // Returns [icon, Spanish description] for a GitHub event
    const describe = ({ type, payload: p = {} }) => {
      switch (type) {
        case "PushEvent": {
          const n = p.size || (p.commits || []).length;
          return [ICONS.push, n > 1 ? `Subí ${n} commits a` : "Subí cambios a"];
        }
        case "PullRequestEvent":
          if (p.action === "merged" || (p.action === "closed" && p.pull_request?.merged)) return [ICONS.merge, "Fusioné un pull request en"];
          return [ICONS.pr, p.action === "opened" ? "Abrí un pull request en" : "Pull request en"];
        case "PullRequestReviewEvent":
          return [ICONS.pr, "Revisé un pull request en"];
        case "IssueCommentEvent":
        case "PullRequestReviewCommentEvent":
          return [ICONS.other, "Comenté en"];
        case "CreateEvent":
          return [ICONS.create, p.ref_type === "repository" ? "Creé el repositorio" : "Creé una rama en"];
        default:
          return null; // forks, stars, deleted branches...: not worth showing
      }
    };

    const relative = new Intl.RelativeTimeFormat("es", { numeric: "auto" });
    const timeAgo = (date) => {
      let value = (new Date(date) - Date.now()) / 1000;
      for (const [limit, unit] of [[60, "second"], [60, "minute"], [24, "hour"], [7, "day"], [4.35, "week"], [12, "month"], [Infinity, "year"]]) {
        if (Math.abs(value) < limit) return relative.format(Math.round(value), unit);
        value /= limit;
      }
    };

    const fetchCached = async (url, key) => {
      try {
        const cached = JSON.parse(sessionStorage.getItem(key));
        if (cached && Date.now() - cached.t < 600000) return cached.d;
      } catch { /* no storage */ }
      const res = await fetch(url, { headers: { Accept: "application/vnd.github+json" } });
      if (!res.ok) throw new Error(res.status);
      const data = await res.json();
      try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), d: data })); } catch { /* no storage */ }
      return data;
    };

    fetchCached(`https://api.github.com/users/${GITHUB_USER}/events/public?per_page=30`, "gh-events").then((events) => {
      // One entry per (event type, repo), latest four
      const seen = new Set();
      const latest = events.filter((e) => describe(e) && !seen.has(e.type + e.repo.name) && seen.add(e.type + e.repo.name)).slice(0, 4);
      if (!latest.length) throw new Error("empty");
      list.innerHTML = latest.map((e) => {
        const [svg, what] = describe(e);
        const repo = e.repo.name.replace(`${GITHUB_USER}/`, "");
        return `<li><a href="https://github.com/${e.repo.name}" target="_blank" rel="noopener"><span class="activity-icon" aria-hidden="true">${svg}</span><span class="activity-text"><span class="activity-what">${what}</span><span class="activity-repo">${repo}</span><span class="activity-when">${timeAgo(e.created_at)}</span></span>${NEW_TAB_NOTE}</a></li>`;
      }).join("");
      if (animate) gsap.from($$("li", list), { opacity: 0, y: 10, duration: 0.5, stagger: 0.08, ease: "power2.out" });
    }).catch(() => {
      list.innerHTML = '<li><span class="activity-icon" aria-hidden="true">•</span><span class="activity-text"><span class="activity-what">Ahora mismo no puedo cargar mi actividad.</span><span class="activity-when">Puedes verla en mi perfil de GitHub.</span></span></li>';
    });
  }

  /* ---------- Glow that follows the cursor on panels, cards and the tools grid ---------- */
  function setupCursorGlow() {
    $$(".panel, .tools, .card, .dossier").forEach((el) => el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--x", `${e.clientX - r.left}px`);
      el.style.setProperty("--y", `${e.clientY - r.top}px`);
    }));
  }

  /* ---------- Magic wand: the toy page changes colour, with sparks ---------- */
  function setupWand() {
    const panel = $(".panel-wand");
    if (!panel) return;
    const words = $$(".wand-page .w", panel);
    let last = null, lastSpark = 0;
    const paint = (word) => {
      word.dataset.c = String(((Number(word.dataset.c) || 0) % 4) + 1);
      word.classList.add("is-touched");
      setTimeout(() => word.classList.remove("is-touched"), 250);
    };
    panel.addEventListener("pointermove", (e) => {
      const under = document.elementFromPoint(e.clientX, e.clientY);
      if (words.includes(under) && under !== last) { paint(under); last = under; }
      const now = performance.now();
      if (!animate || now - lastSpark <= 28) return;
      lastSpark = now;
      const r = panel.getBoundingClientRect();
      const spark = document.createElement("span");
      spark.className = "spark";
      spark.style.left = `${e.clientX - r.left}px`;
      spark.style.top = `${e.clientY - r.top}px`;
      spark.style.background = cssVar(`--wand-${1 + Math.floor(Math.random() * 4)}`);
      panel.appendChild(spark);
      gsap.to(spark, {
        x: gsap.utils.random(-24, 24), y: gsap.utils.random(-30, 10), scale: 0, opacity: 0,
        duration: gsap.utils.random(0.5, 0.9), ease: "power2.out", onComplete: () => spark.remove(),
      });
    });
    panel.addEventListener("pointerleave", () => (last = null));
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
      if (entry.isIntersecting) links.forEach((a) => a.classList.toggle("is-current", a.getAttribute("href") === `#${entry.target.id}`));
    }), { rootMargin: "-45% 0px -50% 0px" });
    links.forEach((a) => { const section = $(a.getAttribute("href")); if (section) observer.observe(section); });
  }

  /* ---------- ASCII band: two hands about to touch ----------
     img/manos.jpg is shrunk to a grid and each cell picks a character by brightness.
     The pointer is a torch: what's near it lights up. Bringing it to the gap between
     the fingertips grows a spark, and touching it fires a lightning bolt between them.
     On touch screens, tapping the band fires the bolt for a second. */
  function setupAsciiBand() {
    const canvas = $("#ascii");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const RAMP = " .,:;-=+*#%@";
    const SPARK_CHARS = "*+#%@&$/\\|<>";
    const LEFT_TIP = { x: 0.468, y: 0.535 }, RIGHT_TIP = { x: 0.517, y: 0.49 }; // fingertips, as a fraction of the photo
    const OFF = { x: -999, y: -999 };
    const [colLow, colMid, colHigh, colLight] = ["--line-strong", "--text-2", "--cream", "--lavender"].map(cssVar);
    const fontFamily = cssVar("--font-mono");
    const randomSpark = () => SPARK_CHARS[Math.floor(Math.random() * SPARK_CHARS.length)];

    let cellW = 6, cellH = 11, fontSize = 10;
    let width = 0, height = 0, cols = 0, rows = 0, t = 0, onScreen = true, frame = 0;
    let luminance = new Float32Array(0);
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
      const pw = photo.naturalWidth, ph = photo.naturalHeight;
      const scale = Math.max(width / pw, (height * 0.62) / ph);
      const ox = width / 2 - ((LEFT_TIP.x + RIGHT_TIP.x) / 2) * pw * scale;
      const oy = (height - ph * scale) / 2;
      const toPx = (p) => ({ x: ox + p.x * pw * scale, y: oy + p.y * ph * scale });
      tipA = toPx(LEFT_TIP); tipB = toPx(RIGHT_TIP);
      gap = { x: (tipA.x + tipB.x) / 2, y: (tipA.y + tipB.y) / 2 };

      const small = document.createElement("canvas");
      small.width = cols; small.height = rows;
      const sctx = small.getContext("2d", { willReadFrequently: true });
      sctx.fillStyle = "#000"; sctx.fillRect(0, 0, cols, rows);
      sctx.drawImage(photo, ox / cellW, oy / cellH, (pw * scale) / cellW, (ph * scale) / cellH);
      let data;
      try { data = sctx.getImageData(0, 0, cols, rows).data; } catch { return; } // file:// blocks reading the pixels
      for (let i = 0; i < cols * rows; i++) {
        const l = data[i * 4] / 255;
        luminance[i] = l < 0.1 ? 0 : Math.min(1, 1.08 * Math.pow((l - 0.1) / 0.9, 0.68)); // black background stays empty
      }
    }

    function resize() {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      width = canvas.clientWidth; height = canvas.clientHeight;
      const mobile = width < 640;
      [cellW, cellH, fontSize] = mobile ? [4, 7, 7] : [6, 11, 10];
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
          const p = points[k - 1], q = points[k];
          const len = Math.hypot(q.x - p.x, q.y - p.y);
          const d = (Math.random() - 0.5) * spread;
          next.push({ x: (p.x + q.x) / 2 - ((q.y - p.y) / len) * d, y: (p.y + q.y) / 2 + ((q.x - p.x) / len) * d }, q);
        }
        points = next;
      }
      return points;
    }

    // The character that draws a step of the bolt: - when it moves sideways, | up or down,
    // and \ or / when it moves diagonally (stepCol and stepRow are -1, 0 or 1)
    function boltChar(stepCol, stepRow) {
      if (stepRow === 0) return "-";
      if (stepCol === 0) return "|";
      if (stepCol === stepRow) return "\\";
      return "/";
    }

    // The grid cells crossed by the straight line from one point to another (Bresenham's algorithm)
    function lineCells(from, to) {
      let col = Math.round(from.x / cellW), row = Math.round(from.y / cellH);
      const endCol = Math.round(to.x / cellW), endRow = Math.round(to.y / cellH);
      const dc = Math.abs(endCol - col), dr = Math.abs(endRow - row);
      const colDir = col < endCol ? 1 : -1, rowDir = row < endRow ? 1 : -1;
      let err = dc - dr;
      const cells = [];
      while (col !== endCol || row !== endRow) {
        const e2 = 2 * err;
        let stepCol = 0, stepRow = 0;
        if (e2 > -dr) { err -= dr; col += colDir; stepCol = colDir; }
        if (e2 < dc) { err += dc; row += rowDir; stepRow = rowDir; }
        cells.push({ c: col, r: row, ch: boltChar(stepCol, stepRow) });
      }
      return cells;
    }

    // Turn the bolt's polyline into grid cells, skipping cells already used
    function toCells(points) {
      const cells = [], seen = new Set();
      for (let k = 1; k < points.length; k++) {
        for (const cell of lineCells(points[k - 1], points[k])) {
          const key = `${cell.c},${cell.r}`;
          if (seen.has(key)) continue;
          seen.add(key);
          cells.push(cell);
        }
      }
      return cells;
    }

    function newBolt() {
      // Start well behind each fingertip so the bolt reads as long
      const dir = { x: tipB.x - tipA.x, y: tipB.y - tipA.y };
      const ext = Math.max(50, width * 0.08) / Math.hypot(dir.x, dir.y);
      const start = { x: tipA.x - dir.x * ext, y: tipA.y - dir.y * ext };
      const end = { x: tipB.x + dir.x * ext, y: tipB.y + dir.y * ext };
      const trunk = zigzag(start, end, Math.hypot(end.x - start.x, end.y - start.y) * 0.45, 5);
      const branches = [];
      for (let n = 2 + Math.floor(Math.random() * 2); n > 0; n--) {
        const from = trunk[2 + Math.floor(Math.random() * (trunk.length - 4))];
        const angle = (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.9) + (Math.random() < 0.5 ? 0 : Math.PI);
        const len = cellH * (2.5 + Math.random() * 3.5);
        const to = { x: from.x + Math.cos(angle) * len * 1.5, y: from.y + Math.sin(angle) * len };
        branches.push(...toCells(zigzag(from, to, len * 0.5, 3)));
      }
      bolt = { trunk: toCells(trunk), branches };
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

    // The flash travels along the arms, from the fingers to the shoulders
    function flashWave(x) {
      const front = (1 - flash) * width * 0.6; // how far from the gap the wave has got
      return flash * Math.max(0, 1 - Math.abs(Math.abs(x - gap.x) - front) / 120);
    }

    // Colour of a normal character: lavender in the flash wave, cream when bright or lit by the torch,
    // and greyer the darker it is
    function cellColor(brightness, torch, wave) {
      if (wave > 0.3) return colLight;
      if (brightness > 0.55 || torch > 0.5) return colHigh;
      if (brightness > 0.22) return colMid;
      return colLow;
    }

    // Paint one cell: a spark near the gap, a glitch character, or the photo's character
    function drawCell(c, r, light) {
      const x = c * cellW, y = r * cellH;
      const base = luminance[r * cols + c] || 0;
      const torch = torchLight(x, y, light.torchRadius);
      const wave = flashWave(x);
      const brightness = Math.min(1, base * (ambient + torch * 0.9 + flash * 0.5) + base * wave * 0.6);
      const rampIndex = Math.min(RAMP.length - 1, Math.floor(brightness * RAMP.length));
      const sparkDistance = Math.hypot((x - gap.x) / 1.6, y - gap.y);
      const spark = Math.max(0, 1 - sparkDistance / light.sparkRadius) * light.sparkStrength;

      if (spark > 0.15 && Math.random() < spark) {
        ctx.fillStyle = spark > 0.55 ? colHigh : colLight;
        ctx.fillText(randomSpark(), x, y);
      } else if (r === glitchRow && rampIndex > 0) {
        ctx.fillStyle = colLight;
        ctx.fillText(randomSpark(), x, y);
      } else if (rampIndex > 0) {
        ctx.fillStyle = cellColor(brightness, torch, wave);
        ctx.fillText(RAMP[rampIndex], x, y);
      }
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

    // Paint the cells of the bolt, clearing what was under them first
    function paintBoltCells(cells) {
      for (const { c, r, ch } of cells) {
        ctx.clearRect(c * cellW, r * cellH, cellW, cellH);
        ctx.fillText(ch, c * cellW, r * cellH - 1);
      }
    }

    // The bolt: fainter lavender branches, and a cream trunk with a lavender halo
    function drawBolt() {
      const flicker = 0.8 + 0.2 * Math.sin(t * 40);
      ctx.save();
      ctx.font = `700 ${fontSize + 2}px ${fontFamily}`;
      ctx.globalAlpha = flash * 0.75 * flicker;
      ctx.fillStyle = colLight;
      paintBoltCells(bolt.branches);
      ctx.globalAlpha = flash * flicker;
      ctx.fillStyle = colHigh;
      ctx.shadowColor = colLight;
      ctx.shadowBlur = 14 * flash;
      paintBoltCells(bolt.trunk);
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
    addEventListener("resize", redraw);
    const band = canvas.parentElement;
    band.addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect();
      Object.assign(pointer, { x: e.clientX - r.left, y: e.clientY - r.top, inside: true });
      if (reducedMotion) draw();
    });
    band.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") tapUntil = t + 60 * 0.018; }); // ~1 s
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

  /* ---------- Wake the Render APIs ----------
     On Render's free plan the APIs sleep when idle and take up to a minute to start.
     Ping them as soon as the page opens so they wake while it's being read; the badge shows progress. */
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

  /* ---------- Scroll progress: a white lightning bolt along the top edge ----------
     The bolt grows with the scroll. Its shape is made of random points joined by
     straight lines (sharp kinks), and the points drift smoothly over time, so the
     bolt keeps changing without jumping. Scrolling makes it change faster. */
  function setupProgressBolt() {
    const canvas = $(".progress");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const HEIGHT = 16, MIDDLE = 7;
    let width = 0, tip = 0, time = 0, flash = 0, lastFrame = performance.now();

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

    // Same inputs always give the same number between -1 and 1
    function random(a, b) {
      const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
      return (n - Math.floor(n)) * 2 - 1;
    }

    // Height of a zigzag at x: straight lines between random points,
    // blended smoothly from one moment to the next
    function zigzag(x, spacing, speed) {
      const i = Math.floor(x / spacing), along = x / spacing - i;
      const t = time * speed, j = Math.floor(t), blend = smooth(t - j);
      const now = lerp(random(i, j), random(i + 1, j), along);
      const next = lerp(random(i, j + 1), random(i + 1, j + 1), along);
      return lerp(now, next, blend);
    }
    const lerp = (a, b, t) => a + (b - a) * t;
    const smooth = (t) => t * t * (3 - 2 * t);

    const between = (min, max) => min + Math.random() * (max - min);

    // Lightning shape: long bends, short sharp kinks and a fast crackle on top.
    // Calmer at the tail, wilder near the tip.
    function boltY(x) {
      const kinks = zigzag(x, 40, 0.5) * 2.2 + zigzag(x, 11, 1.2) * 1.6 + zigzag(x, 4, 6) * 0.7;
      const nearTip = x / tip;
      return MIDDLE + kinks * (0.7 + nearTip * nearTip * 0.5);
    }

    // Draws the current path three times: soft glow, body and bright core.
    // `glow` makes the whole bolt flicker like real lightning.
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

    // Forks: short branches that shoot forward out of the bolt at random spots,
    // sometimes split again, crackle while alive and die out within a second.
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
      fade.addColorStop(0, "rgba(255, 255, 255, 0)");
      fade.addColorStop(Math.max(0, 1 - 320 / tip), "white");
      ctx.strokeStyle = fade;
      ctx.shadowColor = "white";
      ctx.lineJoin = "round";

      ctx.beginPath();
      for (let x = 0; x < tip; x += 2) ctx.lineTo(x, boltY(x));
      ctx.lineTo(tip, boltY(tip));
      strokeGlowing(1);

      ctx.strokeStyle = "white";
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
    const torch = (area, light, x, y) => area?.addEventListener("pointermove", (e) => {
      const r = light.getBoundingClientRect();
      light.style.setProperty(x, `${((e.clientX - r.left) / r.width) * 100}%`);
      light.style.setProperty(y, `${((e.clientY - r.top) / r.height) * 100}%`);
    });
    const heroLight = $(".photo-light"), cardLight = $(".dossier-photo-lit");
    if (heroLight) torch($(".hero"), heroLight, "--mx", "--my");
    if (cardLight) torch($(".dossier"), cardLight, "--px", "--py");
  }

  /* ================= GSAP animations ================= */
  function setupAnimations() {
    gsap.registerPlugin(ScrollTrigger);
    // Fonts and images change the page height once loaded: recompute the trigger positions
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    addEventListener("load", () => ScrollTrigger.refresh());

    setupSmoothScroll();
    animateHero();
    animateHeadings();
    animateAbout();
    animateProjects();
    animateProfile();
    animateFooterSections();
    if (finePointer) {
      $$(".pill").forEach(magnetic);
      $$(".card").forEach((card) => tilt(card, card, 10, 10));
    }
  }

  function follow(el, prop, duration = 0.5) {
    return gsap.quickTo(el, prop, { duration, ease: "power3.out" });
  }

  // Rotates `target` in 3D towards the pointer while it moves over `area`
  function tilt(area, target, degrees, lift) {
    const rotX = follow(target, "rotationX"), rotY = follow(target, "rotationY"), y = follow(target, "y");
    area.addEventListener("pointermove", (e) => {
      const r = target.getBoundingClientRect();
      rotY(((e.clientX - r.left) / r.width - 0.5) * degrees);
      rotX(-((e.clientY - r.top) / r.height - 0.5) * degrees);
      y(-lift);
    });
    area.addEventListener("pointerleave", () => { rotX(0); rotY(0); y(0); });
  }

  // Button drifts a little towards the pointer and springs back on leave
  function magnetic(button) {
    const x = follow(button, "x"), y = follow(button, "y");
    button.addEventListener("pointermove", (e) => {
      const r = button.getBoundingClientRect();
      x((e.clientX - r.left - r.width / 2) * 0.3);
      y((e.clientY - r.top - r.height / 2) * 0.4);
    });
    button.addEventListener("pointerleave", () => { x(0); y(0); });
  }

  // Letters near the pointer rise; `boxes` are measured, `letters` are moved
  function letterWave(area, boxes, letters, { reach, rise, stretch = 0, duration }) {
    const ys = letters.map((l) => follow(l, "y", duration));
    const scales = stretch ? letters.map((l) => follow(l, "scaleY", duration)) : [];
    area.addEventListener("pointermove", (e) => {
      boxes.map((b) => b.getBoundingClientRect()).forEach((r, i) => {
        const strength = Math.max(0, 1 - Math.abs(e.clientX - (r.left + r.width / 2)) / reach);
        ys[i](-strength * rise * r.height);
        if (stretch) scales[i](1 + strength * stretch);
      });
    });
    area.addEventListener("pointerleave", () => { ys.forEach((f) => f(0)); scales.forEach((f) => f(1)); });
  }

  function setupSmoothScroll() {
    if (!window.Lenis) return;
    const lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    scrollToEl = (el) => lenis.scrollTo(el, { duration: 1.4, offset: -120 });
    $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      const target = id === "#inicio" ? 0 : $(id);
      if (target === null) return;
      e.preventDefault();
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
    hero.addEventListener("pointermove", (e) => {
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      photoX(nx * -30); photoY(ny * -20); nameX(nx * 18);
    });
    hero.addEventListener("pointerleave", () => { photoX(0); photoY(0); nameX(0); });
    letterWave(hero, letters, inners, { reach: 320, rise: 0.06, stretch: 0.05, duration: 0.6 });
  }

  // Serif headings rise word by word; intro paragraphs fade up
  function animateHeadings() {
    $$("h2.serif").forEach((h) => {
      const text = h.textContent.trim();
      h.setAttribute("aria-label", text);
      const words = text.split(/\s+/).map((word) => {
        const inner = document.createElement("span");
        inner.textContent = word;
        const outer = document.createElement("span");
        outer.className = "word";
        outer.setAttribute("aria-hidden", "true");
        outer.append(inner);
        return outer;
      });
      h.replaceChildren(...words.flatMap((word, i) => (i ? [" ", word] : [word])));
      gsap.from($$(".word > span", h), { yPercent: 110, duration: 1.1, stagger: 0.05, ease: "expo.out", scrollTrigger: { trigger: h, start: "top 85%" } });
    });
    $$(".about-text, .section-header p, .timeline-aside p, .profile-text p").forEach((el) => {
      gsap.from(el, { opacity: 0, y: 24, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%" } });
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
    $$("[data-count]").forEach((dd) => {
      const n = { v: 0 };
      ScrollTrigger.create({
        trigger: dd, start: "top 90%", once: true,
        onEnter: () => gsap.to(n, {
          v: Number(dd.dataset.count), duration: 1.4, ease: "power2.out",
          onUpdate: () => (dd.textContent = Math.round(n.v)),
          onComplete: () => (dd.textContent = dd.dataset.count),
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
        batch.forEach((project, k) => {
          const lines = $$(".code-line", project);
          if (lines.length) gsap.from(lines, { opacity: 0, x: -10, duration: 0.5, stagger: 0.045, delay: 0.25 + k * 0.08, ease: "power2.out" });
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
        const lineH = lines[0].offsetHeight;
        steps?.kill();
        steps = gsap.timeline({ repeat: -1 });
        lines.forEach((_, i) => steps.to(scan, { y: i * lineH, duration: 0.18, ease: "power2.out" }).to({}, { duration: 0.35 }));
      });
      project.addEventListener("pointerleave", () => { steps?.kill(); gsap.to(scan, { y: 0, duration: 0.2 }); });
    });
  }

  // About me. Left: the lead line and the traits rise in order. Right: the card swings in
  // from below in 3D while a scan line reveals it, the portrait develops like a print in a
  // darkroom, the education rail draws itself stage by stage and the barcode prints last.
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
})();
