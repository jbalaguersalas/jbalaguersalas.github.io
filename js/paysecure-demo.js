import { $, $$ } from "./dom.js";

export function setupPaySecureDemo() {
  const demo = $(".ps-demo");
  if (!demo) return;

  const rows = $$(".ps-row", demo);
  const notice = $(".ps-alert", demo);

  const replay = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 2.5 })
    .fromTo(rows, { opacity: 0, x: -14 }, { opacity: 1, x: 0, duration: 0.4, stagger: 0.55, ease: "power3.out" }, 0.4)
    .fromTo(notice, { opacity: 0, yPercent: 120 }, { opacity: 1, yPercent: 0, duration: 0.6, ease: "expo.out" }, "+=0.6");

  ScrollTrigger.create({
    trigger: demo,
    start: "top 90%",
    end: "bottom 10%",
    onToggle: (trigger) => (trigger.isActive ? replay.play() : replay.pause()),
  });
}
