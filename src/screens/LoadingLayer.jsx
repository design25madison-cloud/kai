import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { loadingPercent } from "../app/loading.js";
import orbLarge from "../assets/loading/orb-large.svg";
import orbCore from "../assets/loading/orb-core.svg";
import orbBottom from "../assets/loading/orb-bottom.svg";

// How long a finished wait stays on screen at 100% (after its number lands) before fading away.
const HOLD_MS = 1100;
// --ease-out and --ease-drawer in tokens.css. The layer is a cover: it fades in while its glow
// swells a little, then the number tumbles in and the status line follows. It leaves as one plain
// fade over the screen underneath.
// The arrival is calm on purpose: a wait is starting, so nothing hurries. The cover and its glow
// fade in on --ease-soft, which has no fast part: the app's other curves leave fast to answer a
// click, and the whole screen changing that fast read as a jolt. The glow comes as one thing that
// barely grows: rising, growing from 70% and arriving one orb after another was three motions at once.
const EASE_OUT = [0.23, 1, 0.32, 1];
const EASE_DRAWER = [0.32, 0.72, 0, 1];
const EASE_SOFT = [0.45, 0, 0.55, 1];
const FADE = { duration: 0.45, ease: EASE_SOFT };
const FADE_OUT = { duration: 0.25, ease: EASE_OUT };
// The glow is three blurred orbs, each drawn by its center (x and y -50%).
const ORBS = [["large", orbLarge], ["core", orbCore], ["bottom", orbBottom]];
const orbIn = (reduce) => ({
  initial: { opacity: 0, x: "-50%", y: "-50%", scale: reduce ? 1 : 0.94 },
  animate: { opacity: 1, x: "-50%", y: "-50%", scale: 1 },
  transition: { duration: 0.45, ease: EASE_SOFT },
});
// The number and the status line wait for the layer to be mostly there.
const NUMBER_DELAY = 0.35;
const STATUS_IN = { duration: 0.3, ease: EASE_SOFT, delay: 0.5 };
// The number rests at 0% for 0.4s before it first moves: it lands about 0.66s in (its delay, then
// two characters tumbling), and counting from the moment it landed read as hurry.
const FIRST_TICK_MS = 1060;

// Each character rises in from below and leaves upward, one after another ("character tumble" in
// Figma). Distances are the Figma pixels (210 in, 170 out) over its 270px type, so they scale with it.
// The times and stagger are Figma's. A character arrives on --ease-drawer, the app's curve for large
// things: these travel about 210px in 240ms, and the sharper --ease-out covered 65px of that in the
// first frame, which looked like dropped frames. It leaves on Figma's ease-in, speeding up as it goes.
const CHAR = {
  in: { y: "0.78em", opacity: 0 },
  show: { y: 0, opacity: 1, transition: { duration: 0.24, ease: EASE_DRAWER } },
  out: { y: "-0.63em", opacity: 0, transition: { duration: 0.12, ease: [0.42, 0, 1, 1] } },
};
const WORD = {
  in: {},
  show: { transition: { staggerChildren: 0.07 } },
  out: { transition: { staggerChildren: 0.04, staggerDirection: -1 } },
};
// The first number, as the screen arrives.
const WORD_FIRST = { ...WORD, show: { transition: { staggerChildren: 0.07, delayChildren: NUMBER_DELAY } } };
const STILL = { in: { opacity: 1 }, show: { opacity: 1 }, out: { opacity: 1 } };

function Tumble({ text, reduce }) {
  const first = useRef(true);
  useEffect(() => { first.current = false; }, []);
  return (
    <div className="loading__number" aria-hidden="true">
      <AnimatePresence mode="wait">
        <motion.span key={text} className="loading__digits" variants={reduce ? STILL : first.current ? WORD_FIRST : WORD} initial="in" animate="show" exit="out">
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
    // The count starts just before the first move, not at mount, so that move is to 1% or 2%:
    // counting through the rest made it one jump to about 7%.
    start.current = performance.now() + FIRST_TICK_MS - 250;
    let timer;
    const tick = () => {
      const next = loadingPercent({ elapsed: performance.now() - start.current, ...latest.current });
      setPct((p) => Math.max(p, next));
      timer = setTimeout(tick, 520 + Math.random() * 240);
    };
    timer = setTimeout(tick, FIRST_TICK_MS);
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
      transition={FADE}
      exit={{ opacity: 0, transition: FADE_OUT }}
    >
      {ORBS.map(([name, src]) => (
        <motion.img key={name} className={`loading__orb loading__orb--${name}`} src={src} alt="" {...orbIn(reduce)} />
      ))}
      <div className="loading__content">
        <Tumble text={`${pct}%`} reduce={reduce} />
        <motion.div className="loading__status" role="status" initial={{ opacity: 0, y: reduce ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} transition={STATUS_IN}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={text} className="loading__label" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.12, ease: EASE_OUT } }} transition={{ duration: 0.2, ease: EASE_OUT }}>
              {text}
            </motion.p>
          </AnimatePresence>
          {hint && !done && <p className="loading__hint">{hint}</p>}
        </motion.div>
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
