// ASCII band: the two hands drawn with characters on a canvas.

import { reducedMotion, cssVar, $ } from "./dom.js";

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
