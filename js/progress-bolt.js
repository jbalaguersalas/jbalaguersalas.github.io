import { reducedMotion, cssVar, $ } from "./dom.js";

export function setupProgressBolt() {
  const canvas = $(".progress");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const HEIGHT = 16, MIDDLE = 7;
  let width = 0, tip = 0, time = 0, flash = 0, lastFrame = performance.now();
  let ink, inkClear;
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

  function fixedRandom(point, moment) {
    const n = Math.sin(point * 127.1 + moment * 311.7) * 43758.5453;
    return (n - Math.floor(n)) * 2 - 1;
  }

  function zigzag(x, spacing, speed) {
    const point = Math.floor(x / spacing), along = x / spacing - point;
    const moments = time * speed, moment = Math.floor(moments), blend = smooth(moments - moment);
    const now = mix(fixedRandom(point, moment), fixedRandom(point + 1, moment), along);
    const next = mix(fixedRandom(point, moment + 1), fixedRandom(point + 1, moment + 1), along);
    return mix(now, next, blend);
  }
  const mix = (a, b, amount) => a + (b - a) * amount;
  const smooth = (amount) => amount * amount * (3 - 2 * amount);

  const between = (min, max) => min + Math.random() * (max - min);

  function boltY(x) {
    const kinks = zigzag(x, 40, 0.5) * 2.2 + zigzag(x, 11, 1.2) * 1.6 + zigzag(x, 4, 6) * 0.7;
    const nearTip = x / tip;
    return MIDDLE + kinks * (0.7 + nearTip * nearTip * 0.5);
  }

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

  const FORK_LIFE = 0.7, FORK_GROW = 0.08;
  let forks = [], clock = 0, nextFork = 0, nextStrike = 0;

  function addFork(x, slope) {
    forks.push({ x, slope, length: between(8, 22), seed: Math.random() * 1000, born: clock });
  }

  function addRandomFork() {
    const x = between(Math.max(0, tip - 260), tip - 6);
    const down = Math.random() < 0.7;                   // more room below the bolt than above
    const slope = down ? between(0.3, 0.8) : between(-0.6, -0.25);
    addFork(x, slope);
    if (Math.random() < 0.35) addFork(x, slope * between(0.3, 0.6));
  }

  function drawFork(fork) {
    const age = clock - fork.born;
    const grown = Math.min(1, age / FORK_GROW);
    const opacity = age < FORK_GROW ? grown : 1 - (age - FORK_GROW) / (FORK_LIFE - FORK_GROW);
    const startY = boltY(fork.x);

    ctx.beginPath();
    ctx.moveTo(fork.x, startY);
    for (let s = 2.5; s <= fork.length * grown; s += 2.5) {
      const kink = zigzag(s + fork.seed, 3, 5) * 1.6;
      const y = startY + fork.slope * s + kink;
      if (y < 1 || y > HEIGHT - 1) break; // ends at the edge of the bar instead of running along it
      ctx.lineTo(fork.x + s, y);
    }
    strokeGlowing(opacity * 0.9);
  }

  function updateForks(seconds, scrolling) {
    clock += seconds;
    forks = forks.filter((fork) => clock - fork.born < FORK_LIFE && fork.x < tip);

    nextFork -= seconds;
    if (nextFork <= 0 && tip > 40) {
      addRandomFork();
      nextFork = between(0.15, 0.5) / (1 + scrolling);
    }

    nextStrike -= seconds;
    if (nextStrike <= 0 && tip > 40) {
      glow = 1.8;
      for (let i = 0; i < 3; i++) addRandomFork();
      nextStrike = between(0.6, 1.8);
    }
    glow += (between(0.75, 1.05) - glow) * 0.3;
  }

  function draw() {
    ctx.clearRect(0, 0, width, HEIGHT);
    if (tip < 20) return;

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
    tip += (target - tip) * Math.min(1, seconds * 10);
    time += seconds * 1.2 + Math.min(0.15, scrolled * 0.002);
    updateForks(seconds, Math.min(3, scrolled * 0.05));

    if (scrollProgress() > 0.995 && flash === 0) flash = 1;
    if (scrollProgress() < 0.98) flash = 0;
    else flash *= 0.95;

    draw();
    requestAnimationFrame(frame);
  }

  addEventListener("resize", resize);
  resize();
  if (reducedMotion) {
    const still = () => { tip = scrollProgress() * width; draw(); };
    addEventListener("scroll", still, { passive: true });
    still();
    return;
  }
  requestAnimationFrame(frame);
}
