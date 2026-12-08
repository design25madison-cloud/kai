import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { loadingPercent } from "../app/loading.js";
import orbLarge from "../assets/loading/orb-large.svg";
import orbCore from "../assets/loading/orb-core.svg";
import orbBottom from "../assets/loading/orb-bottom.svg";

// How long a finished wait stays on screen at 100% (after its number lands) before fading away.
const HOLD_MS = 1100;
const FADE = { duration: 0.3, ease: [0.4, 0, 0.2, 1] };

// Each character rises in from below and leaves upward, one after another ("character tumble" in
// Figma). Distances are the Figma pixels (210 in, 170 out) over its 270px type, so they scale with it.
const CHAR = {
  in: { y: "0.78em", opacity: 0 },
  show: { y: 0, opacity: 1, transition: { duration: 0.24, ease: [0, 0, 0.58, 1] } },
  out: { y: "-0.63em", opacity: 0, transition: { duration: 0.12, ease: [0.42, 0, 1, 1] } },
};
const WORD = {
  in: {},
  show: { transition: { staggerChildren: 0.07 } },
  out: { transition: { staggerChildren: 0.04, staggerDirection: -1 } },
};
const STILL = { in: { opacity: 1 }, show: { opacity: 1 }, out: { opacity: 1 } };

function Tumble({ text, reduce }) {
  return (
    <div className="loading__number" aria-hidden="true">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={text} className="loading__digits" variants={reduce ? STILL : WORD} initial="in" animate="show" exit="out">
          {[...text].map((c, i) => (
            <motion.span key={i} className="loading__char" variants={reduce ? STILL : CHAR}>{c}</motion.span>
          ))}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}

function LoadingScreen({ label, doneLabel, hint, floor = 0, tau, done }) {
  const reduce = useReducedMotion();
  const [pct, setPct] = useState(0);
  const start = useRef(0);
  const latest = useRef(null);
  latest.current = { floor, tau, done };

  // Uneven ticks, so the number moves in irregular jumps like the Figma timeline. It only ever rises.
  // Never faster than one tumble (out about 0.2s, in about 0.3s), so changes don't pile up mid-roll.
  useEffect(() => {
    start.current = performance.now();
    let timer;
    const tick = () => {
      const next = loadingPercent({ elapsed: performance.now() - start.current, ...latest.current });
      setPct((p) => Math.max(p, next));
      timer = setTimeout(tick, 520 + Math.random() * 240);
    };
    timer = setTimeout(tick, 520);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => { if (done) setPct(100); }, [done]);

  const text = done ? doneLabel : label;
  return (
    <motion.div
      className="loading"
      role="progressbar"
      aria-label={text}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={FADE}
    >
      <img className="loading__orb loading__orb--large" src={orbLarge} alt="" />
      <img className="loading__orb loading__orb--core" src={orbCore} alt="" />
      <img className="loading__orb loading__orb--bottom" src={orbBottom} alt="" />
      <div className="loading__content">
        <Tumble text={`${pct}%`} reduce={reduce} />
        <div className="loading__status" role="status">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={text} className="loading__label" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              {text}
            </motion.p>
          </AnimatePresence>
          {hint && !done && <p className="loading__hint">{hint}</p>}
        </div>
      </div>
    </motion.div>
  );
}

// Covers the app while a wait runs. `wait` describes the current one ({ kind, label, doneLabel,
// hint, floor, tau }) or is null. When a wait ends in `succeeded`, the layer stays up at 100% for a
// moment over the screen that's now underneath, then fades; one that ends in an error just goes.
export default function LoadingLayer({ wait, succeeded }) {
  const kind = wait ? wait.kind : "";
  const [seenKind, setSeenKind] = useState(kind);
  const [held, setHeld] = useState(null);
  const last = useRef(wait);
  if (wait) last.current = wait;

  // Adjusted during render (not in an effect), so the layer never unmounts for a frame between the
  // wait ending and the hold starting.
  if (kind !== seenKind) {
    setSeenKind(kind);
    setHeld(!kind && seenKind && succeeded ? last.current : null);
  }
  useEffect(() => {
    if (!held) return;
    const timer = setTimeout(() => setHeld(null), HOLD_MS);
    return () => clearTimeout(timer);
  }, [held]);

  const shown = wait || held;
  return (
    <AnimatePresence>
      {shown && <LoadingScreen key="loading" {...shown} done={!wait} />}
    </AnimatePresence>
  );
}
