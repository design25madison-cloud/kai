// Widths for a panel docked to the right edge that the user can drag wider or narrower, after
// Squire's lib/panel-width.ts. The hook that uses these is useResizableWidth in ProjectChrome.jsx.

// The page beside the panel is what's being edited, so it keeps at least this much.
export const PAGE_MIN_WIDTH = 480;

// `width` held between `min` and what the window leaves once the page has its share. In a window
// too narrow for that, the panel can still reach `fallback`, the width it had before it could be dragged.
export function clampWidth(width, viewport, min, fallback) {
  const max = Math.max(min, fallback, viewport - PAGE_MIN_WIDTH);
  return Math.round(Math.max(min, Math.min(width, max)));
}

// A stored width, or the fallback when it's missing or isn't a usable number.
export function parseStoredWidth(raw, fallback) {
  const value = Number(raw);
  return raw != null && String(raw).trim() !== "" && Number.isFinite(value) && value > 0 ? value : fallback;
}
