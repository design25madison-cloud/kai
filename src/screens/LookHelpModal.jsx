import { useEffect, useRef } from "react";
import { LOOK_HELP, TILE_SIZES } from "./lookHelp.js";
import { usePresence } from "./ProjectChrome.jsx";
import xClose from "../assets/x-close.svg";
import helpCircle from "../assets/help-circle.svg";

const pct = (n, of) => `${(n / of) * 100}%`;

// Example modal for one look-and-feel word (images) or Voice tone (example lines).
// Uses the native <dialog> in modal mode: the browser traps focus inside it,
// closes it on Escape and returns focus to the "?" button afterwards. Once closed it stays
// mounted, showing the last word, for its exit fade (.look-help in onboarding.css).
export default function LookHelpModal({ word, onClose }) {
  const ref = useRef(null);
  const live = LOOK_HELP[word];
  const last = useRef(live);
  if (live) last.current = live;
  const help = usePresence(Boolean(live), 150) && last.current;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (live && !d.open) d.showModal();
    if (!live && d.open) d.close();
  }, [live]);

  if (!help) return null;
  const titleId = "look-help-title";

  return (
    <dialog
      ref={ref}
      className="look-help"
      aria-labelledby={titleId}
      onClose={onClose}
      // A click on the backdrop lands on the <dialog> itself; clicks inside land on its children.
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
    >
      <div className="look-help__header">
        <h2 className="look-help__title" id={titleId}>{help.title}</h2>
        <p className="look-help__body">{help.body}</p>
        <button className="look-help__close" type="button" aria-label="Close" onClick={() => ref.current.close()}>
          <img src={xClose} width="20" height="20" alt="" />
        </button>
      </div>
      {help.examples ? (
        <ol className="look-help__examples">
          {help.examples.map((line, i) => (
            <li className="look-help__example" key={i}>
              <span className="look-help__example-num" aria-hidden="true">[{i + 1}]</span>
              <q className="look-help__example-line">{line}</q>
            </li>
          ))}
        </ol>
      ) : (
      <div className="look-help__mosaic" aria-hidden="true">
        {[0, 2, 4].map((start) => (
          <div className="look-help__col" key={start}>
            {help.tiles.slice(start, start + 2).map((t, j) => <Tile key={j} tile={t} size={TILE_SIZES[start + j]} />)}
          </div>
        ))}
      </div>
      )}
    </dialog>
  );
}

function Tile({ tile, size }) {
  const [W, H] = size;
  const [l, t, w, h] = tile.box;
  const place = { left: pct(l, W), top: pct(t, H), width: pct(w, W), height: pct(h, H) };
  const clip = typeof tile.fit === "object" ? tile.fit.clip : null;
  return (
    <div className="look-help__tile" style={tile.bg ? { background: tile.bg } : undefined}>
      {clip ? (
        <div className="look-help__clip" style={place}>
          <img src={tile.src} alt="" style={{ left: `${clip[0]}%`, top: `${clip[1]}%`, width: `${clip[2]}%`, height: `${clip[3]}%` }} />
        </div>
      ) : (
        <img src={tile.src} alt="" style={{ ...place, objectFit: tile.fit }} />
      )}
    </div>
  );
}

// "?" beside a slider end; opens that word's help modal. helpKey picks the LOOK_HELP entry when the
// same word means something else on another step (Warm on Branding vs Warm on Voice).
export function HelpButton({ label, helpKey, ariaLabel, onOpen }) {
  return (
    <button className="help-tip__btn" type="button" aria-label={ariaLabel || `What ${label} looks like`} aria-haspopup="dialog" onClick={() => onOpen(helpKey || label)}>
      <img src={helpCircle} width="16" height="16" alt="" />
    </button>
  );
}
