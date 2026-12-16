// ASCII band: the two hands drawn with characters on a canvas.

import { reducedMotion, cssVar, $ } from "./dom.js";
import { samplePhoto } from "./ascii-band/sample.js";
import { zigzag, measureHand } from "./ascii-band/geometry.js";
import { traceVeins } from "./ascii-band/veins.js";

/* ---------- ASCII band: two hands about to touch ----------
   img/manos.jpg as characters (darker pixel, lighter character). The pointer is a torch; near the gap
   between the fingertips a spark grows, and touching it (or tapping, on mobile) fires a bolt. */
export function setupAsciiBand() {
  const canvas = $("#ascii");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const RAMP = " .:;coxO%#@"; // from empty to full; no - = + (they draw horizontal stripes)
  const SPARK_CHARS = "*+#%@&$/\\|<>";
  const LEFT_TIP = { x: 0.491, y: 0.525 }, RIGHT_TIP = { x: 0.517, y: 0.496 }; // index fingertips, as a fraction of the photo
  const OFF = { x: -999, y: -999 };
  // Colours live in CSS (--ascii-*) and are read again when the theme changes
  const colors = {};
  const readColors = () => {
    const [low, mid, high, light, core, tip, halo, haloClear] = [
      "--ascii-low", "--ascii-mid", "--ascii-high", "--ascii-bolt", "--ascii-core", "--ascii-tip", "--ascii-halo", "--ascii-halo-clear",
    ].map(cssVar);
    Object.assign(colors, { low, mid, high, light, core, tip, halo, haloClear, boltBlur: Number(cssVar("--ascii-blur")) || 16 });
  };
  readColors();
  document.addEventListener("themechange", readColors);
  const fontFamily = cssVar("--font-mono");
  const randomSpark = () => SPARK_CHARS[Math.floor(Math.random() * SPARK_CHARS.length)];

  // The grid of characters over the canvas, in CSS pixels; luminance is one brightness (0 to 1) per cell
  const grid = { width: 0, height: 0, cols: 0, rows: 0, cellW: 6, cellH: 11, luminance: new Float32Array(0) };
  let fontSize = 10;
  let t = 0, onScreen = true, frame = 0;
  // The surge: when the pointer lets go, electricity runs from both fingertips over the hands and arms
  // like veins: many thin branches that split and spread until they reach the end of the arms.
  // They are drawn with characters: bolt characters on the growing tips and a lavender trail behind.
  const SURGE_TIME = 1.6;    // time for the veins to grow to the end of the arms (t grows ~1 per second)
  const VEIN_TAIL = 40;      // length of the lavender trail behind a growing tip, in cells
  const FRONT = 2;           // what the charge is right on the growing tip of a vein
  const VEINS = 45;          // how many veins are traced from the fingertips each time
  const BOLT_CHARS = "/\\|-+*";
  let hand = { distance: new Float32Array(0), cells: [] }; // steps from each cell to the nearest fingertip, and the hand cells in that order
  const surge = {
    start: -1,                       // when the current surge began, or -1
    reach: 1,                        // steps from the fingertips to the furthest point, plus the trail
    veins: [],                       // the cells of all the veins this time, nearest to the fingertips first
    charge: new Float32Array(0),     // charge of each cell from the veins this frame
  };
  let wasTouching = false;
  const tips = { a: OFF, b: OFF, gap: OFF }; // fingertips and the middle of the gap, in pixels
  const pointer = { ...OFF, inside: false };
  let ambient = 1;  // overall brightness (dims when the torch comes in)
  let pull = 0;     // 0 far from the gap, 1 on it
  let flash = 0;    // the flash on touch, fading out
  let bolt = null, nextBoltAt = 0, tapUntil = -1;
  let glitchRow = -1, glitchUntil = 0;

  const photo = new Image();
  photo.src = "img/manos.jpg";

  function sample() {
    const sampled = samplePhoto(photo, grid, LEFT_TIP, RIGHT_TIP);
    grid.luminance = sampled.luminance;
    if (sampled.tips) Object.assign(tips, sampled.tips);
    measureHandDistance();
  }

  function measureHandDistance() {
    hand = measureHand(grid, tips.a, tips.b);
    surge.charge = new Float32Array(grid.cols * grid.rows);
    // hand.cells go from nearest to furthest, so the last one is the furthest from the fingertips
    surge.reach = hand.cells.length ? hand.distance[hand.cells.at(-1)] + VEIN_TAIL : 1;
    // A surge running on the old grid would point at the wrong cells: stop it
    surge.veins = [];
    surge.start = -1;
  }

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    grid.width = canvas.clientWidth; grid.height = canvas.clientHeight;
    const mobile = grid.width < 640;
    [grid.cellW, grid.cellH, fontSize] = mobile ? [4, 7, 7] : [4, 8, 7.5]; // small cells = more detail in the fingers
    canvas.width = grid.width * dpr; canvas.height = grid.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = `500 ${fontSize}px ${fontFamily}`;
    ctx.textBaseline = "top";
    grid.cols = Math.ceil(grid.width / grid.cellW); grid.rows = Math.ceil(grid.height / grid.cellH);
    sample();
  }

  function newBolt() {
    // Two strands that start and end exactly at the fingertips; branches are sized to the gap so they don't outgrow it
    const gapLength = Math.hypot(tips.b.x - tips.a.x, tips.b.y - tips.a.y);
    const spread = Math.max(grid.cellH * 1.5, gapLength * 0.5);
    const trunk = zigzag(tips.a, tips.b, spread, 4);
    const strands = [trunk, zigzag(tips.a, tips.b, spread * 0.7, 3)];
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
      glitchRow = Math.floor(Math.random() * grid.rows);
      glitchUntil = t + 0.25;
    }
    if (t > glitchUntil) glitchRow = -1;
  }

  // The closer the pointer gets to the gap between the fingertips, the stronger the spark;
  // touching it (or tapping on mobile) fires the bolt
  function updateTouch() {
    ambient += ((pointer.inside ? 0.7 : 1) - ambient) * 0.06;
    const gapDist = pointer.inside ? Math.hypot((pointer.x - tips.gap.x) / 1.4, pointer.y - tips.gap.y) : 9999;
    pull += (Math.max(0, 1 - gapDist / 260) - pull) * 0.12;

    const touching = gapDist < Math.max(40, grid.cellH * 4.5) || t < tapUntil;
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

  // One surge per release: new veins are traced from the whole hands and arms back to the fingertips,
  // and they light up from the fingertips outwards, a little faster at first
  function updateSurge(released) {
    if (released && !reducedMotion && hand.cells.length) {
      surge.start = t;
      surge.veins = traceVeins(hand, grid, VEINS);
    }
    const progress = surge.start < 0 ? 1 : (t - surge.start) / SURGE_TIME;
    const front = progress < 1 ? (1 - Math.pow(1 - progress, 1.6)) * surge.reach : -1;
    if (progress >= 1) surge.start = -1;
    surge.charge.fill(0);
    if (front < 0) return;
    for (const cell of surge.veins) {
      const behind = front - hand.distance[cell];
      if (behind < 0) break; // the vein hasn't grown this far yet
      surge.charge[cell] = behind < 1.5 ? FRONT : Math.max(0, 1 - behind / VEIN_TAIL);
    }
  }

  // Colour of a normal character (the surge has its own colour): cream when bright or lit by the torch,
  // and greyer the darker it is
  function cellColor(brightness, torch) {
    if (brightness > 0.55 || torch > 0.5) return colors.high;
    if (brightness > 0.22) return colors.mid;
    return colors.low;
  }

  // Paint one cell: a spark near the gap, a glitch character, the surge, or the photo's character
  function drawCell(c, r, light) {
    const x = c * grid.cellW, y = r * grid.cellH;
    const base = grid.luminance[r * grid.cols + c] || 0;
    const torch = torchLight(x, y, light.torchRadius);
    // How strongly the veins light this cell: FRONT on a growing tip, fading to 0 along the trail
    const charge = surge.charge[r * grid.cols + c];
    const brightness = Math.min(1, base * (ambient + torch * 0.9 + flash * 0.3) + charge * 0.7);
    const rampIndex = Math.min(RAMP.length - 1, Math.floor(brightness * RAMP.length));
    const sparkDistance = Math.hypot((x - tips.gap.x) / 1.6, y - tips.gap.y);
    const spark = Math.max(0, 1 - sparkDistance / light.sparkRadius) * light.sparkStrength;

    if (spark > 0.15 && Math.random() < spark) {
      ctx.fillStyle = spark > 0.55 ? colors.high : colors.light;
      fillBold(randomSpark(), x, y);
    } else if (r === glitchRow && rampIndex > 0) {
      ctx.fillStyle = colors.light;
      ctx.fillText(randomSpark(), x, y);
    } else if (charge > 1.5 && Math.random() < 0.8) {
      // the crackling front of the surge: bolt characters instead of the photo's
      ctx.fillStyle = colors.light;
      fillBold(BOLT_CHARS[Math.floor(Math.random() * BOLT_CHARS.length)], x, y);
    } else if (charge > 0.3 && rampIndex > 0) {
      ctx.fillStyle = colors.light;
      fillBold(RAMP[rampIndex], x, y);
    } else if (rampIndex > 0) {
      ctx.fillStyle = cellColor(brightness, torch);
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
      torchRadius: Math.max(140, grid.width * 0.13),
      sparkRadius: grid.cellH * (flash > 0.5 ? 1.6 : 2.2 + pull * 1.6),
      sparkStrength: Math.max(beat, pull * 0.8) * (1 - flash * 0.9), // while the bolt is on, the spark steps aside
    };
    for (let r = 0; r < grid.rows; r++) {
      for (let c = 0; c < grid.cols; c++) drawCell(c, r, light);
    }
  }

  // On touch the whole band tints lavender for an instant
  function drawFlashTint() {
    if (flash <= 0.6) return;
    ctx.save();
    ctx.globalAlpha = (flash - 0.6) * 0.15;
    ctx.fillStyle = colors.light;
    ctx.fillRect(0, 0, grid.width, grid.height);
    ctx.restore();
  }

  // One strand of the bolt as a real line: a wide lavender glow, then a thin bright core on top
  function strokeStrand(points, glowWidth, coreWidth) {
    ctx.beginPath();
    points.forEach((point, k) => (k ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y)));
    ctx.strokeStyle = colors.light;
    ctx.lineWidth = glowWidth;
    ctx.shadowColor = colors.light;
    ctx.shadowBlur = colors.boltBlur;
    ctx.stroke();
    ctx.strokeStyle = colors.core;
    ctx.lineWidth = coreWidth;
    ctx.shadowBlur = colors.boltBlur * 0.4;
    ctx.stroke();
  }

  // A round glow where the bolt touches a fingertip
  function drawTipGlow(tip, radius) {
    const glow = ctx.createRadialGradient(tip.x, tip.y, 0, tip.x, tip.y, radius);
    glow.addColorStop(0, colors.tip);
    glow.addColorStop(0.35, colors.halo);
    glow.addColorStop(1, colors.haloClear);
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
    const tipGlow = Math.min(grid.cellH * 2.2, Math.hypot(tips.b.x - tips.a.x, tips.b.y - tips.a.y) * 0.4);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = flash * flicker;
    drawTipGlow(tips.a, tipGlow);
    drawTipGlow(tips.b, tipGlow);
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, grid.width, grid.height);
    updateGlitch();
    updateTouch();
    drawGrid();
    drawFlashTint();
    if (bolt) drawBolt();
  }

  const TIME_STEP = 0.018; // animation time added per frame
  let tick = 0;
  function loop() {
    t += TIME_STEP;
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
  band.addEventListener("pointerdown", (event) => { if (event.pointerType !== "mouse") tapUntil = t + 60 * TIME_STEP; }); // a tap: ~1 s of bolt (60 frames)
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
