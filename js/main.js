import { root, animate } from "./dom.js";
import { setupThemeToggle } from "./theme.js";
import { setupTimeline } from "./timeline.js";
import { setupCopyEmail } from "./contact.js";
import { setupCodePanels, setupFilters, setupTechChips, wakeRenderApis } from "./projects.js";
import { setupGithubActivity } from "./github-activity.js";
import { setupCursorGlow, setupWand, setupHeroLight } from "./pointer-effects.js";
import { setupNavbar } from "./navbar.js";
import { setupAsciiBand } from "./ascii-band.js";
import { setupProgressBolt } from "./progress-bolt.js";
import { setupGitBranch } from "./git-branch.js";
import { setupAnimations } from "./animations.js";

// One broken feature must not stop the rest, or leave the page without "ready"
function run(setup) {
  try {
    setup();
  } catch (error) {
    console.error(error);
  }
}

[
  setupThemeToggle,
  setupCopyEmail,
  setupCodePanels,
  setupFilters,
  setupTechChips,
  setupGithubActivity,
  setupCursorGlow,
  setupWand,
  setupNavbar,
  setupAsciiBand,
  wakeRenderApis,
  setupTimeline,
  setupHeroLight,
  setupProgressBolt,
  setupGitBranch,
].forEach(run);
root.classList.add("ready");
if (animate) run(setupAnimations);
