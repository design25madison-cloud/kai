// Motion sized to how far something travels, after Squire's lib/glide.ts and Expand.
// The page and a tall region are the largest things the app moves, so they take the gentler
// --ease-drawer and more time the farther they go: a long jump at a short jump's pace lurches.
// The browser's own smooth scroll sets its own pace, so section jumps use glideIntoView instead.

// How long a page glide of `distance` px takes: 300ms, plus 0.3ms a px, up to 550ms.
export function glideMs(distance) {
  return Math.min(300 + Math.abs(distance) * 0.3, 550);
}

// How a region `height` px tall unfolds: at the app's pace on --ease-out up to 240px, then 0.5ms
// more a px on --ease-drawer, up to 450ms. --ease-out covers a third of the way in its first frame,
// which reads as a jump on a tall region.
export function expandMotion(height) {
  if (height <= 240) return { ms: 220, ease: "--ease-out" };
  return { ms: Math.round(Math.min(220 + (height - 240) * 0.5, 450)), ease: "--ease-drawer" };
}

// `cubic-bezier(x1, y1, x2, y2)` as a function of progress (0 to 1); linear for anything else.
export function cubicBezier(timing) {
  const points = /cubic-bezier\(([^)]+)\)/.exec(timing)?.[1]?.split(",").map(Number);
  if (!points || points.length !== 4 || points.some(Number.isNaN)) return (p) => p;
  const [x1, y1, x2, y2] = points;
  const at = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t ** 2 * (1 - t) + t ** 3;
  return (p) => {
    if (p <= 0) return 0;
    if (p >= 1) return 1;
    // The curve's x only rises from 0 to 1, so halving finds the t for this progress.
    let low = 0;
    let high = 1;
    for (let step = 0; step < 24; step += 1) {
      const mid = (low + high) / 2;
      if (at(x1, x2, mid) < p) low = mid;
      else high = mid;
    }
    return at(y1, y2, (low + high) / 2);
  };
}

// The reader taking over: any of these stops a glide where it stands.
const TAKEOVER = ["wheel", "touchstart", "pointerdown", "keydown"];

// Scrolls the page until `el`'s top sits at its scroll-margin-top, on --ease-drawer over glideMs of
// the distance; at once under reduced motion. The target is measured again every frame, so the
// glide lands on the layout as it stands at the end. Resolves when it lands or the reader takes over.
// shortcut: scrolls the page only, as every section jump does today; a jump inside a scrolling box
// needs Squire's scrollerOf.
export function glideIntoView(el) {
  const page = document.scrollingElement || document.documentElement;
  const target = () => {
    const to = page.scrollTop + el.getBoundingClientRect().top - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
    return Math.min(Math.max(to, 0), page.scrollHeight - page.clientHeight);
  };
  const from = page.scrollTop;
  if (Math.abs(target() - from) < 2) return Promise.resolve();
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    page.scrollTop = target();
    return Promise.resolve();
  }
  const ease = cubicBezier(getComputedStyle(document.documentElement).getPropertyValue("--ease-drawer"));
  const duration = glideMs(target() - from);
  return new Promise((resolve) => {
    let stopped = false;
    const stop = () => { stopped = true; };
    const done = () => {
      TAKEOVER.forEach((e) => window.removeEventListener(e, stop, true));
      resolve(!stopped); // false: the reader took over, so the caller shouldn't point at the target.
    };
    TAKEOVER.forEach((e) => window.addEventListener(e, stop, { capture: true, passive: true }));
    const start = performance.now();
    const step = (now) => {
      if (stopped) return done();
      const progress = Math.min((now - start) / duration, 1);
      page.scrollTop = from + (target() - from) * ease(progress);
      if (progress < 1) requestAnimationFrame(step);
      else done();
    };
    requestAnimationFrame(step);
  });
}

// A short tint on what the user just acted on: [data-highlight] in results.css. Set here rather
// than by React so a repeat click replays it.
export function highlight(el) {
  el.removeAttribute("data-highlight");
  void el.offsetWidth; // Restarts the animation.
  el.setAttribute("data-highlight", "");
  const end = (e) => {
    if (e.target !== el) return; // One of its children's animations, bubbling up.
    el.removeAttribute("data-highlight");
    el.removeEventListener("animationend", end);
  };
  el.addEventListener("animationend", end);
}
