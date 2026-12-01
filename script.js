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
      chip.setAttribute("aria-label", `${tech}: ver ${count === 1 ? "la práctica" : `las ${count} prácticas`} que la usan`);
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
          return [ICONS.push, n > 1 ? `Subió ${n} commits a` : "Subió cambios a"];
        }
        case "PullRequestEvent":
          if (p.action === "merged" || (p.action === "closed" && p.pull_request?.merged)) return [ICONS.merge, "Fusionó un pull request en"];
          return [ICONS.pr, p.action === "opened" ? "Abrió un pull request en" : "Pull request en"];
        case "CreateEvent":
          return [ICONS.create, p.ref_type === "repository" ? "Creó el repositorio" : "Creó una rama en"];
        default:
          return [ICONS.other, "Actividad en"];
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
      const latest = events.filter((e) => !seen.has(e.type + e.repo.name) && seen.add(e.type + e.repo.name)).slice(0, 4);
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
    $$(".panel, .tools, .card").forEach((el) => el.addEventListener("pointermove", (e) => {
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
    ["proyectos", "recorrido", "contacto"].forEach((id) => { const s = document.getElementById(id); if (s) observer.observe(s); });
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

    // Rasterise the polyline into grid cells (Bresenham), each with a / \ | - matching its direction
    function toCells(points) {
      const cells = [], seen = new Set();
      for (let k = 1; k < points.length; k++) {
        let c0 = Math.round(points[k - 1].x / cellW), r0 = Math.round(points[k - 1].y / cellH);
        const c1 = Math.round(points[k].x / cellW), r1 = Math.round(points[k].y / cellH);
        const dc = Math.abs(c1 - c0), dr = Math.abs(r1 - r0), sc = c0 < c1 ? 1 : -1, sr = r0 < r1 ? 1 : -1;
        let err = dc - dr;
        while (c0 !== c1 || r0 !== r1) {
          const e2 = 2 * err; let mc = 0, mr = 0;
          if (e2 > -dr) { err -= dr; c0 += sc; mc = sc; }
          if (e2 < dc) { err += dc; r0 += sr; mr = sr; }
          const key = `${c0},${r0}`;
          if (seen.has(key)) continue;
          seen.add(key);
          cells.push({ c: c0, r: r0, ch: mr === 0 ? "-" : mc === 0 ? "|" : mc === mr ? "\\" : "/" });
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

    function draw() {
      ctx.clearRect(0, 0, width, height);
      // Now and then a row glitches for a moment
      if (!reducedMotion && t > glitchUntil && Math.random() < 0.01) { glitchRow = Math.floor(Math.random() * rows); glitchUntil = t + 0.25; }
      if (t > glitchUntil) glitchRow = -1;

      ambient += ((pointer.inside ? 0.7 : 1) - ambient) * 0.06;
      const gapDist = pointer.inside ? Math.hypot((pointer.x - gap.x) / 1.4, pointer.y - gap.y) : 9999;
      pull += (Math.max(0, 1 - gapDist / 260) - pull) * 0.12;
      if (gapDist < Math.max(40, cellH * 4.5) || t < tapUntil) {
        flash = 1;
        // Reshape ~8 times per second
        if (t > nextBoltAt) { newBolt(); nextBoltAt = t + 0.08 + Math.random() * 0.06; }
      } else {
        flash *= 0.95; // fades out in a bit over half a second
        if (flash < 0.03) bolt = null;
      }

      const torchRadius = Math.max(140, width * 0.13);
      const beat = reducedMotion ? 0.6 : Math.pow(0.5 + 0.5 * Math.sin(t * (2.2 + pull * 6)), 3);
      const sparkRadius = cellH * (flash > 0.5 ? 1.6 : 2.2 + pull * 1.6);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * cellW, y = r * cellH;
          const base = luminance[r * cols + c] || 0;
          const torch = pointer.inside ? Math.pow(Math.max(0, 1 - Math.hypot((x - pointer.x) / 1.3, y - pointer.y) / torchRadius), 1.6) : 0;
          // The flash travels along the arms, from the fingers to the shoulders
          const wave = flash * Math.max(0, 1 - Math.abs(Math.abs(x - gap.x) - (1 - flash) * width * 0.6) / 120);
          const v = Math.min(1, base * (ambient + torch * 0.9 + flash * 0.5) + base * wave * 0.6);
          const i = Math.min(RAMP.length - 1, Math.floor(v * RAMP.length));
          // While the bolt is on, the spark steps aside
          const spark = Math.max(0, 1 - Math.hypot((x - gap.x) / 1.6, y - gap.y) / sparkRadius) * Math.max(beat, pull * 0.8) * (1 - flash * 0.9);

          if (spark > 0.15 && Math.random() < spark) {
            ctx.fillStyle = spark > 0.55 ? colHigh : colLight;
            ctx.fillText(randomSpark(), x, y);
          } else if (r === glitchRow && i > 0) {
            ctx.fillStyle = colLight;
            ctx.fillText(randomSpark(), x, y);
          } else if (i > 0) {
            ctx.fillStyle = wave > 0.3 ? colLight : v > 0.55 || torch > 0.5 ? colHigh : v > 0.22 ? colMid : colLow;
            ctx.fillText(RAMP[i], x, y);
          }
        }
      }

      // On touch the whole band tints lavender for an instant
      if (flash > 0.6) {
        ctx.save(); ctx.globalAlpha = (flash - 0.6) * 0.15; ctx.fillStyle = colLight;
        ctx.fillRect(0, 0, width, height); ctx.restore();
      }
      if (bolt) {
        const flicker = 0.8 + 0.2 * Math.sin(t * 40);
        const paintCells = (cells) => cells.forEach(({ c, r, ch }) => {
          ctx.clearRect(c * cellW, r * cellH, cellW, cellH);
          ctx.fillText(ch, c * cellW, r * cellH - 1);
        });
        ctx.save();
        ctx.font = `700 ${fontSize + 2}px ${fontFamily}`;
        ctx.globalAlpha = flash * 0.75 * flicker; ctx.fillStyle = colLight; // branches: lavender, fainter
        paintCells(bolt.branches);
        ctx.globalAlpha = flash * flicker; ctx.fillStyle = colHigh;          // trunk: cream core, lavender halo
        ctx.shadowColor = colLight; ctx.shadowBlur = 14 * flash;
        paintCells(bolt.trunk);
        ctx.restore();
      }
    }

    function loop() {
      t += 0.018;
      draw();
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
      // no-cors: the response can't be read, but the promise settles once the server answers
      fetch(project.dataset.wakeUrl, { mode: "no-cors", cache: "no-store" })
        .then(() => setBadge("En línea", false), () => badge && (badge.textContent = "En línea (puede tardar)"));
    });
  }

  /* ---------- Timeline: the row in the middle of the screen lights up ---------- */
  function setupTimeline() {
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => entry.target.classList.toggle("is-active", entry.isIntersecting)),
      { rootMargin: "-35% 0px -35% 0px" });
    $$(".timeline-item").forEach((item) => (reducedMotion ? item.classList.add("is-active") : observer.observe(item)));
  }

  /* ---------- Scroll progress: a white lightning bolt along the top edge ----------
     The bolt grows with the scroll. Its path is fractal (midpoint displacement), so it
     has the fine, crooked detail of real lightning, and forked branches split off it.
     It re-strikes a few times a second, crackles harder while you scroll, and fires
     a flash when you reach the end of the page. */
  function setupProgressBolt() {
    const canvas = $(".progress");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const GLOW = "#ffffff", BODY = "#f1eefa", CORE = "#ffffff";
    const H = 16, MID = 5;
    let width = 0, tip = 0, energy = 0, flash = 0, wasEnd = false;
    let bolt = [], branches = [], nextStrike = 0, lastScroll = scrollY, last = performance.now();

    function resize() {
      const dpr = Math.min(devicePixelRatio || 1, 3);
      width = canvas.clientWidth;
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      strike(); draw();
    }

    const progress = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      return max > 0 ? Math.min(1, scrollY / max) : 0;
    };
    const clampY = (y) => Math.max(2, Math.min(H - 2, y));

    // Midpoint displacement: split the segment, push the middle sideways, repeat
    // with half the push until the pieces are tiny. Result: crooked, detailed lightning.
    function fractal(ax, ay, bx, by, disp, out) {
      const len = Math.hypot(bx - ax, by - ay);
      if (len < 3) { out.push([bx, by]); return; }
      const nx = -(by - ay) / len, ny = (bx - ax) / len, off = (Math.random() - 0.5) * 2 * disp;
      const mx = (ax + bx) / 2 + nx * off, my = clampY((ay + by) / 2 + ny * off);
      fractal(ax, ay, mx, my, disp * 0.56, out);
      fractal(mx, my, bx, by, disp * 0.56, out);
    }

    // A forked branch heading back and out from the bolt; it may split again
    function branch(x, y, len, angle, depth) {
      const ex = x + Math.cos(angle) * len, ey = clampY(y + Math.sin(angle) * len);
      const pts = [[x, y]];
      fractal(x, y, ex, ey, len * 0.22, pts);
      branches.push({ pts, depth });
      if (depth < 2 && Math.random() < 0.55) {
        const p = pts[Math.floor(pts.length * (0.3 + Math.random() * 0.4))];
        branch(p[0], p[1], len * 0.55, angle + (Math.random() - 0.5) * 1.4, depth + 1);
      }
    }

    function strike() {
      bolt = []; branches = [];
      if (tip < 20) return;
      // The main bolt is built from chunks with kinked joints, each one fractal inside
      const wild = 0.75 + energy * 0.4;
      let x = 0, y = MID;
      bolt.push([x, y]);
      while (x < tip) {
        const nx = Math.min(tip, x + 34 + Math.random() * 30);
        const t = nx / tip, ny = nx >= tip ? MID : clampY(MID + (Math.random() - 0.5) * (1.6 + t * t * 3.5) * wild);
        fractal(x, y, nx, ny, (1.4 + t * 1.4) * wild, bolt);
        x = nx; y = ny;
      }
      // Branches cluster near the tip, more of them while scrolling
      const count = Math.random() < 0.5 ? 0 : 1 + Math.floor(energy * 1.5);
      for (let k = 0; k < count; k++) {
        const p = bolt[Math.floor(bolt.length * (0.55 + Math.random() * 0.43))];
        const up = Math.random() < 0.5 ? -1 : 1;
        branch(p[0], p[1], 6 + Math.random() * 10 * wild, Math.PI + up * (0.35 + Math.random() * 0.6), 0);
      }
    }

    function path(pts) {
      ctx.beginPath();
      pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    }

    function draw() {
      ctx.clearRect(0, 0, width, H);
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
      if (flash > 0.01) {
        const wash = ctx.createLinearGradient(0, 0, 0, H);
        wash.addColorStop(0, `rgba(255,255,255,${flash * 0.18})`); wash.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = wash; ctx.fillRect(0, 0, width, H);
      }
      if (bolt.length < 2) return;
      ctx.lineCap = "round"; ctx.lineJoin = "round";

      // Fade in from the left so the bolt reads as travelling towards the tip
      const fadeTo = (color) => {
        const g = ctx.createLinearGradient(0, 0, tip, 0);
        g.addColorStop(0, "rgba(255,255,255,0)");
        g.addColorStop(Math.min(0.9, Math.max(0, 1 - 320 / tip)), color);
        g.addColorStop(1, color);
        return g;
      };
      const power = Math.min(1, 0.7 + energy * 0.3 + flash);

      // Glow, body and white-hot core: three passes from wide and soft to thin and bright
      ctx.shadowColor = GLOW;
      path(bolt); ctx.strokeStyle = fadeTo(GLOW); ctx.globalAlpha = 0.3 * power; ctx.lineWidth = 2; ctx.shadowBlur = 8; ctx.stroke();
      ctx.strokeStyle = fadeTo(BODY); ctx.globalAlpha = 0.9 * power; ctx.lineWidth = 0.9; ctx.shadowBlur = 3; ctx.stroke();
      ctx.strokeStyle = fadeTo(CORE); ctx.globalAlpha = power; ctx.lineWidth = 0.5; ctx.shadowBlur = 0; ctx.stroke();

      for (const b of branches) {
        const w = 1 - b.depth * 0.3;
        path(b.pts);
        ctx.strokeStyle = GLOW; ctx.globalAlpha = 0.4 * w * power; ctx.lineWidth = 1.6 * w; ctx.shadowBlur = 7; ctx.stroke();
        ctx.strokeStyle = BODY; ctx.globalAlpha = 0.85 * w * power; ctx.lineWidth = 0.75 * w; ctx.shadowBlur = 3; ctx.stroke();
        ctx.strokeStyle = CORE; ctx.globalAlpha = 0.7 * w * power; ctx.lineWidth = 0.45; ctx.shadowBlur = 0; ctx.stroke();
      }
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    }

    function loop(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const moved = Math.abs(scrollY - lastScroll); lastScroll = scrollY;
      energy += (Math.min(1, moved * 0.03) - energy) * (moved ? 0.25 : 0.05);
      tip += (progress() * width - tip) * 0.25;

      const atEnd = progress() > 0.995;
      if (atEnd && !wasEnd) { flash = 1; energy = 1; }
      wasEnd = atEnd;
      flash *= 0.93;

      // Re-strike a few times a second, faster while scrolling
      nextStrike -= dt;
      if (nextStrike <= 0) { strike(); nextStrike = 0.28 - energy * 0.08 + Math.random() * 0.14; }
      draw();
      requestAnimationFrame(loop);
    }

    addEventListener("resize", resize);
    resize();
    if (reducedMotion) { // a still bolt that only follows the scroll
      const still = () => { tip = progress() * width; strike(); draw(); };
      addEventListener("scroll", still, { passive: true }); still();
      return;
    }
    requestAnimationFrame(loop);
  }

  /* ---------- Hero portrait torch (works without GSAP too) ---------- */
  function setupHeroLight() {
    const hero = $(".hero"), light = $(".photo-light");
    if (!hero || !light || !finePointer) return;
    hero.addEventListener("pointermove", (e) => {
      const r = light.getBoundingClientRect();
      light.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
      light.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
    });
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
      h.innerHTML = text.split(/\s+/).map((w) => `<span class="word" aria-hidden="true"><span>${w}</span></span>`).join(" ");
      gsap.from($$(".word > span", h), { yPercent: 110, duration: 1.1, stagger: 0.05, ease: "expo.out", scrollTrigger: { trigger: h, start: "top 85%" } });
    });
    $$(".about-text, .section-header p, .timeline-aside p").forEach((el) => {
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
    // Stats count up from zero when they appear
    $$(".card-stats dd[data-count]").forEach((dd) => {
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

  function animateFooterSections() {
    gsap.from(".tools > *", { opacity: 0, y: 12, duration: 0.6, stagger: 0.03, ease: "power2.out", scrollTrigger: { trigger: ".tools", start: "top 80%" } });
    gsap.from(".contact-inner", { scale: 0.9, opacity: 0.3, ease: "none", scrollTrigger: { trigger: ".contact", start: "top bottom", end: "top 30%", scrub: true } });
    const contactLetters = $$(".contact-title span");
    gsap.from(contactLetters, { yPercent: 100, opacity: 0, duration: 1, stagger: 0.04, ease: "expo.out", scrollTrigger: { trigger: ".contact-title", start: "top 85%" } });
    if (finePointer) letterWave($(".contact-title"), contactLetters, contactLetters, { reach: 200, rise: 0.12, duration: 0.5 });
    gsap.from(".footer-name span", { yPercent: 100, duration: 1.2, stagger: 0.06, ease: "expo.out", scrollTrigger: { trigger: ".footer-name", start: "top 95%" } });
  }
})();
