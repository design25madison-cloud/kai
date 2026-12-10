// Widths for a panel docked to the right edge that the user can drag wider or narrower, after
// Squire's lib/panel-width.ts. The hook that uses these is useResizableWidth in ProjectChrome.jsx.

// The page beside the panel is what's being edited, and its layout answers to the window's width,
// not to the room it has left, so squeezed further it keeps its wide layout in a narrow space. 900px
// is what the designers' own layout leaves it: a 1280px window with the panel at its 380px.
export const PAGE_MIN_WIDTH = 900;
// A side panel is for reading and typing short text; past this its lines only get harder to read,
// however wide the window is.
export const PANEL_MAX_WIDTH = 640;

// `width` held between `min` and the most the panel may take: what the window leaves once the page
// has its share, never more than PANEL_MAX_WIDTH. In a window too narrow for that, the panel can
// still reach `fallback`, the width it had before it could be dragged.
export function clampWidth(width, viewport, min, fallback) {
  const max = Math.max(min, Math.min(PANEL_MAX_WIDTH, Math.max(fallback, viewport - PAGE_MIN_WIDTH)));
  return Math.round(Math.max(min, Math.min(width, max)));
}

// A stored width, or the fallback when it's missing or isn't a usable number.
export function parseStoredWidth(raw, fallback) {
  const value = Number(raw);
  return raw != null && String(raw).trim() !== "" && Number.isFinite(value) && value > 0 ? value : fallback;
}
