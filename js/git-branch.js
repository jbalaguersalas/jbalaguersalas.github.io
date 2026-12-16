// Git branch timeline in the left gutter (wide screens only).

import { $ } from "./dom.js";

/* ---------- Git branch timeline (left gutter, wide screens only) ---------- */
export function setupGitBranch() {
  const branch = $(".git-branch");
  if (!branch) return;

  const nodesEl = $(".git-nodes", branch);

  // Decorative commits (made-up hashes), one per section. All strings are ours, never from the API or the user
  const COMMITS = [
    { sel: ".project.full.has-demo",                 hash: "9db462b", msg: "feat: furniro" },
    { sel: "#paysecure",                             hash: "6ce659d", msg: "feat: paysecure" },
    { sel: ".project.wide.has-demo",                 hash: "b951268", msg: "feat: rastro" },
    { sel: '[data-wake-url*="fitval"]',              hash: "a3f8c01", msg: "feat: fitval" },
    { sel: "#sobre-mi",                              hash: "e7d4b21", msg: "feat: portfolio" },
    { sel: "#recorrido",                             hash: "5c0e9a4", msg: "docs: recorrido" },
    { sel: 'section[aria-labelledby="stack-title"]', hash: "2f81d6e", msg: "chore: stack" },
    { sel: "#contacto",                              hash: null,      msg: "✉ hablamos", mod: "contact" },
  ].filter(({ sel }) => $(sel));

  // Helper: build one node with createElement (no innerHTML on dynamic data)
  function makeNode(hash, msg, mod) {
    const node = document.createElement("div");
    node.className = `git-node${mod ? ` git-node--${mod}` : ""}`;
    const dot = document.createElement("div");
    dot.className = "git-dot";
    const label = document.createElement("div");
    label.className = "git-label";
    if (hash) {
      const hashEl = document.createElement("span");
      hashEl.className = "git-hash";
      hashEl.textContent = hash; // static — safe
      label.append(hashEl);
    }
    if (msg) {
      const msgEl = document.createElement("span");
      msgEl.className = "git-msg";
      msgEl.textContent = msg; // static — safe
      label.append(msgEl);
    }
    node.append(dot, label);
    return node;
  }

  // HEAD label (always visible at the top, not scroll-tracked)
  const headLabel = document.createElement("div");
  headLabel.className = "git-head-label";
  const headRef = document.createElement("span");
  headRef.className = "git-head-ref";
  headRef.textContent = "HEAD";
  const headBranch = document.createElement("span");
  headBranch.className = "git-head-branch";
  headBranch.textContent = "→ main";
  headLabel.append(headRef, headBranch);
  branch.append(headLabel);

  // HEAD commit node (diamond ◆) pinned near the top — no label (headLabel covers it)
  const headNode = makeNode(null, null, "head");
  headNode.style.top = "0%"; // where the spark starts
  nodesEl.append(headNode);

  // Commit nodes mapped to page sections
  const commits = COMMITS.map(({ sel, hash, msg, mod }) => {
    const node = makeNode(hash, msg, mod);
    nodesEl.append(node);
    return { target: $(sel), node, at: 0 };
  });

  // A section counts as reached when its top passes this line of the viewport (65 % down)
  const MARKER = 0.65;
  const FADE_OUT = 0.3; // how long the fade-out lasts, in screen heights
  let startY = 0; // scroll where the branch starts: the ASCII hands have just left the screen
  let endY = 1;   // scroll where the branch reaches "✉ hablamos" and starts fading out

  // Measure the page once (not on every frame): where the branch starts and ends,
  // and the point of the branch (0..1) where each commit sits.
  function measure() {
    const pageY = (el) => el.getBoundingClientRect().top + window.scrollY;
    const reachedAt = (el) => pageY(el) - window.innerHeight * MARKER;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const hands = $(".ascii-band");
    const contact = $("#contacto");

    startY = hands ? pageY(hands) + hands.offsetHeight : 0;
    // FADE_OUT before the contact block comes up from the bottom, so its colour never covers the branch
    const contactY = contact ? pageY(contact) - window.innerHeight * (1 + FADE_OUT) : maxScroll;
    endY = Math.max(startY + 1, Math.min(maxScroll, contactY));

    commits.forEach((commit) => {
      // A project hidden by the filter has no box: its dot hides too
      commit.node.hidden = commit.target.offsetParent === null;
      commit.at = clamp01((reachedAt(commit.target) - startY) / (endY - startY));
      commit.node.style.top = `${commit.at * 100}%`;
    });
    update();
  }

  // Spark, fill and dots all read the same progress, so the spark touches a dot as it lights up
  function update() {
    const progress = clamp01((window.scrollY - startY) / (endY - startY));
    // Fades in after the hands; fades out at the end, finishing just as the contact section peeks in
    const fadeIn  = clamp01((window.scrollY - startY) / (window.innerHeight * 0.25));
    const fadeOut = clamp01((window.scrollY - endY) / (window.innerHeight * FADE_OUT));
    branch.style.setProperty("--branch-alpha", String(fadeIn * (1 - fadeOut)));
    branch.style.setProperty("--branch-progress", String(progress));

    // The last commit passed is the section being read: it stays active with its label
    let current = -1;
    commits.forEach((commit, i) => { if (!commit.node.hidden && progress >= commit.at) current = i; });
    commits.forEach(({ node, at }, i) => {
      node.classList.toggle("is-active", i === current);
      node.classList.toggle("is-reached", i !== current && progress >= at);
    });
    headNode.classList.toggle("is-active", current === -1);
    headNode.classList.toggle("is-reached", current !== -1);
  }

  function clamp01(value) {
    return Math.min(1, Math.max(0, value));
  }

  let framePending = false;
  window.addEventListener("scroll", () => {
    if (framePending) return;
    framePending = true;
    requestAnimationFrame(() => { update(); framePending = false; });
  }, { passive: true });

  // Fonts, images and the project filter change the page height: measure again when that happens
  new ResizeObserver(measure).observe(document.body);
  // Also on resize: measure() uses innerHeight, which changes without the body resizing (mobile URL bar)
  window.addEventListener("resize", measure, { passive: true });
}
