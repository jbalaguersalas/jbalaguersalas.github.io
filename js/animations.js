// GSAP animations, smooth scroll (Lenis), the screenshot tours and the PaySecure demo.

import { finePointer, setScrollToEl, cssVar, $, $$ } from "./dom.js";
import { follow, tilt, magnetic, letterWave } from "./pointer-effects.js";
import { projects } from "./projects.js";
import { setupPaySecureDemo } from "./paysecure-demo.js";

/* ================= GSAP animations ================= */
export function setupAnimations() {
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
  setupPaySecureDemo();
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

function setupSmoothScroll() {
  if (!window.Lenis) return;
  const lenis = new Lenis({ duration: 1.1, smoothWheel: true });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  const navClearance = parseFloat(cssVar("--nav-clearance")) || 0;
  setScrollToEl((el) => lenis.scrollTo(el, { duration: 1.4, offset: -navClearance }));
  $$('a[href^="#"]').forEach((link) => link.addEventListener("click", (event) => {
    const id = link.getAttribute("href");
    const target = id === "#inicio" ? 0 : $(id);
    if (target === null) return;
    event.preventDefault();
    // Lenis ignores CSS scroll-margin, so apply it by hand
    const margin = target === 0 ? 0 : parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    lenis.scrollTo(target, { duration: 1.4, offset: -margin });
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
  letters.forEach((letter, i) => gsap.to(letter, { x: (i - 2) * 60, yPercent: [-22, 14, -8, 18, -14][i % 5], rotate: (i - 2) * 3, ease: "none", scrollTrigger: exit }));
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
    y: 80, opacity: 0, rotation: (i) => [-5, 0, 5][i % 3], duration: 1.2, stagger: 0.12, ease: "expo.out",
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
    const panel = $(".panel", project);
    if (panel) tilt(project, panel, 8, 6); // the rows in the exercise list have no panel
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
