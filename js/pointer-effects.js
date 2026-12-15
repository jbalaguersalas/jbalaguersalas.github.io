// Effects that follow the pointer: cursor glow, magic wand, portrait torches, tilt, magnetic buttons, letter wave.

import { animate, finePointer, cssVar, $, $$ } from "./dom.js";

/* ---------- Glow that follows the cursor on panels, cards and the tools grid ---------- */
export function setupCursorGlow() {
  $$(".panel, .tools, .card, .dossier").forEach((box) => box.addEventListener("pointermove", (event) => {
    const rect = box.getBoundingClientRect();
    box.style.setProperty("--x", `${event.clientX - rect.left}px`);
    box.style.setProperty("--y", `${event.clientY - rect.top}px`);
  }));
}

/* ---------- Magic wand: the toy page changes colour, with sparks ---------- */
export function setupWand() {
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

/* ---------- Portrait torches: hero photo and the About card (work without GSAP too) ---------- */
export function setupHeroLight() {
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

// Returns a function that glides `property` of `element` to each value it's given
export function follow(element, property, duration = 0.5) {
  return gsap.quickTo(element, property, { duration, ease: "power3.out" });
}

// Rotates `target` in 3D towards the pointer while it moves over `area`
export function tilt(area, target, degrees, lift) {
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
export function magnetic(button) {
  const moveX = follow(button, "x"), moveY = follow(button, "y");
  button.addEventListener("pointermove", (event) => {
    const rect = button.getBoundingClientRect();
    moveX((event.clientX - rect.left - rect.width / 2) * 0.3);
    moveY((event.clientY - rect.top - rect.height / 2) * 0.4);
  });
  button.addEventListener("pointerleave", () => { moveX(0); moveY(0); });
}

// Letters near the pointer rise; `boxes` are measured, `letters` are moved
export function letterWave(area, boxes, letters, { reach, rise, stretch = 0, duration }) {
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
