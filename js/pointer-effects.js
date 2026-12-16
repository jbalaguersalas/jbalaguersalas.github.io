// Effects that follow the pointer: cursor glow, portrait torches, tilt, magnetic buttons, letter wave.

import { finePointer, $, $$ } from "./dom.js";

/* ---------- Glow that follows the cursor on panels, cards and the tools grid ---------- */
export function setupCursorGlow() {
  $$(".panel, .tools, .card, .dossier").forEach((box) => box.addEventListener("pointermove", (event) => {
    const rect = box.getBoundingClientRect();
    box.style.setProperty("--x", `${event.clientX - rect.left}px`);
    box.style.setProperty("--y", `${event.clientY - rect.top}px`);
  }));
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
