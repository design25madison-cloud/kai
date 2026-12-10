import { useEffect, useRef, useState } from "react";
import { clampWidth, parseStoredWidth } from "../app/panelWidth.js";
import KaiLogo from "./KaiLogo.jsx";

// Closes a menu on Escape or a press outside it. Put the returned ref on the element that wraps
// both the menu and the button that opens it.
export function useDismiss(open, close) {
  const ref = useRef(null);
  const latest = useRef(close);
  latest.current = close;
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === "Escape") latest.current(); };
    const onPress = (e) => { if (ref.current && !ref.current.contains(e.target)) latest.current(); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPress);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPress);
    };
  }, [open]);
  return ref;
}

// Keeps something a click opened on screen for `ms` after it closes, so the stylesheet can play its
// exit on [data-closing]. Returns false while it's gone, else props to spread on it: closing, it's
// inert, as if already gone.
export function usePresence(open, ms) {
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  useEffect(() => {
    if (open || !mounted) return undefined;
    const timer = setTimeout(() => setMounted(false), ms);
    return () => clearTimeout(timer);
  }, [open, mounted, ms]);
  return mounted && (open ? {} : { "data-closing": "", inert: "" });
}

const KEY_STEP = 24;

// Drag-to-resize for a panel docked to the right edge, after Squire's useResizableWidth. The width
// is written to `cssVar` on the page as the pointer moves, so the panel and the page beside it
// follow the hand without React re-rendering the screen; the returned width updates when the drag
// ends, on an arrow key and when the window changes. `roomy` says whether the window still has
// roomFor beside the panel, and does change mid-drag, as the edge crosses that line. The width is
// remembered under storageKey. The drag is never eased.
export function useResizableWidth({ storageKey, cssVar, defaultWidth, minWidth, roomFor }) {
  const clamp = (w) => clampWidth(w, window.innerWidth, minWidth, defaultWidth);
  // The width asked for, before the window's limit: shrinking the window must not replace it, or
  // growing the window back would leave the panel stuck at the shrunk size.
  const preferred = useRef(null);
  if (preferred.current == null) {
    let stored = null;
    try { stored = window.localStorage.getItem(storageKey); } catch { /* Storage can be blocked. */ }
    preferred.current = parseStoredWidth(stored, defaultWidth);
  }
  const [size, setSize] = useState(() => ({ width: clamp(preferred.current), viewport: window.innerWidth }));
  const live = useRef(size.width);
  const stop = useRef(null);
  // Whether the window still has roomFor beside the panel. Kept apart from size so it can change
  // mid-drag: setting it to what it already is re-renders nothing, so only crossing the line does.
  const [roomy, setRoomy] = useState(() => window.innerWidth - size.width >= roomFor);
  const show = (w) => { live.current = w; document.documentElement.style.setProperty(cssVar, `${w}px`); setRoomy(window.innerWidth - w >= roomFor); };
  const keep = (w) => {
    setSize({ width: w, viewport: window.innerWidth });
    try { window.localStorage.setItem(storageKey, String(w)); } catch { /* It then lasts for the visit only. */ }
  };

  useEffect(() => {
    show(size.width);
    const onResize = () => { const w = clamp(preferred.current); show(w); setSize({ width: w, viewport: window.innerWidth }); };
    window.addEventListener("resize", onResize);
    return () => { window.removeEventListener("resize", onResize); stop.current?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onPointerDown = (e) => {
    e.preventDefault();
    const startX = e.clientX, startWidth = live.current, handle = e.currentTarget;
    // Docked right, so dragging left (a smaller clientX) widens it.
    const onMove = (move) => { preferred.current = clamp(startWidth + (startX - move.clientX)); show(preferred.current); };
    // Captured, the drag keeps its moves and its release even outside the window.
    handle.setPointerCapture(e.pointerId);
    const end = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      handle.removeEventListener("lostpointercapture", end);
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
      stop.current = null;
      keep(live.current);
    };
    stop.current = end;
    document.body.style.userSelect = "none";
    // The resize cursor holds for the whole drag, not only while the pointer is over the handle.
    document.body.style.cursor = "col-resize";
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    handle.addEventListener("lostpointercapture", end);
  };
  const onKeyDown = (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    preferred.current = clamp(live.current + (e.key === "ArrowLeft" ? KEY_STEP : -KEY_STEP));
    show(preferred.current);
    keep(preferred.current);
  };

  return {
    width: size.width,
    roomy,
    handleProps: {
      onPointerDown, onKeyDown, role: "separator", tabIndex: 0, title: "Drag to resize", "aria-orientation": "vertical",
      "aria-valuenow": size.width, "aria-valuemin": minWidth, "aria-valuemax": clampWidth(Infinity, size.viewport, minWidth, defaultWidth),
    },
  };
}

// Inside a project, the logo leads back to the project list.
export function HomeLogo({ vm, size = "md", className = "" }) {
  if (!vm.inProject) return <KaiLogo size={size} className={className} />;
  return (
    <button className={`logo-btn ${className}`} type="button" onClick={vm.toProjects} aria-label="Your projects">
      <KaiLogo size={size} />
    </button>
  );
}

export function SaveStatus({ vm }) {
  if (!vm.inProject || !vm.saveLabel) return null;
  return (
    <span className="save-status" role="status" title={vm.saveError || undefined} data-state={vm.saveError ? "error" : vm.saveLabel === "Saved" ? "saved" : undefined}>
      {vm.saveLabel === "Saved" && (
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      )}
      {vm.saveLabel}
    </span>
  );
}

export function AccountMenu({ vm }) {
  const [open, setOpen] = useState(false);
  const menu = useDismiss(open, () => setOpen(false));
  const shown = usePresence(open, 100);
  return (
    <div className="relative" ref={menu}>
      <button className="icon-btn icon-btn--round" type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" aria-label="Account">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
        </svg>
      </button>
      {shown && (
        <div className="menu menu--end account-menu" role="menu" {...shown}>
          <span className="account-menu__email">{vm.userEmail}</span>
          {vm.inProject && <button className="menu__item" type="button" role="menuitem" onClick={vm.toProjects}>Your projects</button>}
          <button className="menu__item" type="button" role="menuitem" onClick={vm.logOut}>Log out</button>
        </div>
      )}
    </div>
  );
}
