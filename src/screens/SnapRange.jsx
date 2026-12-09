import { useEffect, useRef, useState } from "react";

// A five-stop slider (0 to 4). The handle follows the pointer while dragging and settles on the
// nearest tick on release; arrow keys move one stop. Tick marks show the stops, and a label above
// the handle names the stop it is on or heading for. The answer is only ever one of the five stops.
// unset: nobody has answered yet. The handle sits grey in the middle until it is clicked, dragged or keyed.
export default function SnapRange({ val, set, words, unset = false, ...rest }) {
  const [pos, setPos] = useState(val);
  const [dragging, setDragging] = useState(false);
  const at = useRef(pos);
  at.current = pos;
  // Whenever the handle isn't on its stop (after a drag, a key press or a filled-in answer), slide it there.
  useEffect(() => {
    if (dragging || at.current === val) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setPos(val);
    const from = at.current, t0 = performance.now();
    let raf = requestAnimationFrame(function tick(t) {
      const k = Math.max(0, Math.min(1, (t - t0) / 160)); // A frame's timestamp can be just before t0.
      setPos(k === 1 ? val : from + (val - from) * (1 - (1 - k) ** 5)); // The same shape as --ease-out.
      if (k < 1) raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, [val, dragging]);

  const near = Math.round(pos);
  const commit = (n) => set({ target: { value: String(Math.max(0, Math.min(4, n))) } });
  const release = () => { if (dragging) { commit(near); setDragging(false); } };
  // Enter and Space keep the stop it is on, so the middle can be chosen from the keyboard too.
  const keys = { ArrowLeft: val - 1, ArrowDown: val - 1, PageDown: val - 1, ArrowRight: val + 1, ArrowUp: val + 1, PageUp: val + 1, Home: 0, End: 4, Enter: val, " ": val };
  const idle = unset && !dragging;
  return (
    <div className={`look-slider__track${dragging ? " is-dragging" : ""}${idle ? " is-unset" : ""}`} style={{ "--pct": idle ? "0%" : `${pos * 25}%`, "--at": pos / 4 }}>
      <input
        {...rest}
        className="look-slider__range"
        type="range"
        min="0"
        max="4"
        step="0.01"
        value={pos}
        onChange={(e) => { setDragging(true); setPos(Number(e.target.value)); }}
        onPointerDown={() => setDragging(true)} // A click on the handle that doesn't move it still answers.
        onPointerUp={release}
        onPointerCancel={release}
        onBlur={release}
        onKeyDown={(e) => { if (e.key in keys) { e.preventDefault(); commit(keys[e.key]); } }}
        aria-valuetext={idle ? "Not set" : words[near]}
      />
      {[0, 1, 2, 3, 4].map((n) => Math.abs(pos - n) > 0.14 && (
        <span className={`look-slider__tick${!idle && n < pos ? " is-filled" : ""}`} key={n} style={{ "--at": n / 4 }} aria-hidden="true" />
      ))}
      <span className="look-slider__bubble" aria-hidden="true">{words[near]}</span>
    </div>
  );
}
