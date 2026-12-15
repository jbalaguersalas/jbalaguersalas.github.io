// Scroll progress shown as a lightning bolt along the top edge.

import { reducedMotion, cssVar, $ } from "./dom.js";

/* ---------- Scroll progress: a lightning bolt along the top edge, in the text colour ----------
   It grows with the scroll. Its shape is random points joined by straight lines that drift
   smoothly over time, so it keeps changing without jumping. Scrolling makes it change faster. */
export function setupProgressBolt() {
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
