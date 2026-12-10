import { Fragment, useEffect, useRef, useState } from "react";
import { glideIntoView, highlight } from "../app/glide.js";
import { brokenImage, referenceImage, splitLabel } from "../app/referenceImages.js";
import { usePresence } from "./ProjectChrome.jsx";

// One side of a proposed image swap. A label with no photo keeps the plain tile.
function SwapImage({ state, label }) {
  const image = referenceImage(label), text = splitLabel(label)[0];
  return (
    <div className="swap-image">
      <span className="t-11px c-muted">{state}</span>
      <span className="swap-image__frame">{image && <img src={image.src} alt={text} onError={() => brokenImage(image.src)} title={`${image.author}, ${image.license}`} />}</span>
      <span className="t-12px">{text}</span>
    </div>
  );
}

// Minutes and seconds since a request was sent, ticking. Hidden from screen readers so the live log isn't read out every second.
function Elapsed({ since }) {
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t); }, []);
  const sec = Math.max(0, Math.floor((Date.now() - since) / 1000));
  return <span aria-hidden="true">{Math.floor(sec / 60)}:{String(sec % 60).padStart(2, "0")}</span>;
}

// The Show link: glide to the section the edit changed, then tint it so the eye finds it.
function show(e, href) {
  const el = document.querySelector(href);
  if (!el) return;
  e.preventDefault();
  glideIntoView(el).then((landed) => landed !== false && highlight(el));
}

export default function PreciseEditingPanel({ vm: now, resize }) {
  const shown = usePresence(now.cmode, 150);
  // While it slides out it keeps what it showed: closing clears the draft at once.
  const open = useRef(now);
  if (now.cmode) open.current = now;
  const vm = now.cmode ? now : open.current;
  // Requests sent since the panel opened rise in (.tile-in); the ones already there don't.
  const [since, setSince] = useState(now.cid);
  if (!shown && since !== now.cid) setSince(now.cid);
  // Focused without scrolling: the panel is still fading in.
  const input = useRef(null);
  useEffect(() => {
    if (now.cmode) input.current?.focus({ preventScroll: true });
  }, [now.cmode]);
  return (
    <>
      {shown && (
        <aside className="ai-panel fixed top-0 right-0 bottom-0 z-15 bg-bg bd-l-1px-solid-line flex col" aria-label="AI edits" {...shown}>
          {/* Its left edge is its handle (.ai-panel__resize in results.css). */}
          <span className="ai-panel__resize" aria-label="Resize the AI edits panel" {...resize} />
          <div className="p-16px-18px bd-b-1px-solid-divider flex items-flex-start gap-12px">
            <div className="flex-1 flex col gap-2px">
              <span className="t-16px w-600">AI edits</span>
              <span className="t-12px c-muted">{vm.cur.title} · {vm.cmCount}</span>
            </div>
            <button className="ai-panel__close w-px-32px h-32px r-50pct bd-1px-solid-grey-1 bg-bg p-0 flex items-center justify-center" type="button" onClick={vm.toggleCmode} aria-label="Close AI edits">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          <div className="flex-1 overfl-auto-v2 p-16px-18px flex col gap-14px" role="log" aria-live="polite">
            {vm.allCm.map((cmt) => (
              <Fragment key={cmt.id}>
                <div className={cmt.id > since ? "tile-in flex col gap-8px" : "flex col gap-8px"}>
                  <div className="self-flex-end maxw-88pct p-10px-12px r-12px bg-ink c-bg flex col gap-6px">
                    <span className="t-14px lh-1_45">{cmt.text}</span>
                    <span className="self-flex-start t-11px p-2px-8px r-9px bg-ink-2">{cmt.where}</span>
                  </div>
                  <div className="self-flex-start w-px-100pct p-12px r-12px bg-bg bd-1px-solid-grey-2 flex col gap-10px">
                    {cmt.thinking && (
                      <div className="flex gap-8px items-center wrap">
                        <span className="t-13px c-ink-2 flex-1">Working on {cmt.label}… <Elapsed since={cmt.started} /> This can take a minute or two.</span>
                        <button className="p-8px-14px r-pill bd-1px-solid-grey-1 bg-bg t-13px" type="button" onClick={cmt.cancel}>Cancel</button>
                      </div>
                    )}
                    {cmt.canApply && (
                      <div className="flex gap-8px items-center wrap">
                        <span className="t-13px c-ink-2 flex-1" role={cmt.error ? "alert" : undefined}>{cmt.error || cmt.idle || "Suggestion rejected."}</span>
                        <button className="p-8px-14px r-pill bd-1px-solid-grey-1 bg-bg t-13px" type="button" onClick={cmt.apply}>{cmt.error || cmt.idle ? "Try again" : "Try another version"}</button>
                      </div>
                    )}
                    {cmt.isApplied && (
                      <span className="t-13px c-ink">Applied and locked. <a className="c-ink-2" href={cmt.href} onClick={(e) => show(e, cmt.href)}>Show</a></span>
                    )}
                    {(cmt.isApplied || cmt.canApply) && (
                      <button className="self-flex-start p-6px-12px r-pill bd-1px-solid-grey-1 bg-bg t-12px" type="button" onClick={cmt.remove}>{cmt.isApplied ? "Remove from list (keeps the change)" : "Remove from list"}</button>
                    )}
                    {cmt.proposed && (
                      <>
                        <span className="t-13px lh-1_5">{cmt.summary}</span>
                        {cmt.isColors && (
                          <div className="flex col gap-6px">
                            <div className="flex gap-6px items-center">
                              <span className="w-px-44px t-11px c-muted">Before</span>
                              {cmt.bSw.map((sw, i_) => (
                                <Fragment key={i_}>
                                  <span className="w-px-36px h-26px r-5px bd-1px-solid-line" style={{ background: sw.hex }} />
                                </Fragment>
                              ))}
                            </div>
                            <div className="flex gap-6px items-center">
                              <span className="w-px-44px t-11px c-muted">After</span>
                              {cmt.aSw.map((sw, i_) => (
                                <Fragment key={i_}>
                                  <span className="w-px-36px h-26px r-5px bd-1px-solid-line" style={{ background: sw.hex }} />
                                </Fragment>
                              ))}
                            </div>
                          </div>
                        )}
                        {cmt.isText && (
                          <div className="flex col gap-4px t-13px">
                            <span><span className="c-muted">Before:</span> {cmt.bText}</span>
                            <span><span className="c-muted">After:</span> {cmt.aText}</span>
                          </div>
                        )}
                        {cmt.isWord && (
                          <div className="flex col gap-6px">
                            <div className="p-8px-12px r-6px bg-bg flex gap-10px items-center">
                              <span className="w-px-40px t-11px c-muted">Before</span>
                              <span className="t-22px" style={{ fontFamily: `'${cmt.bFont}', sans-serif`, letterSpacing: cmt.bTrack }}>{vm.wordUpper}</span>
                            </div>
                            <div className="p-8px-12px r-6px bg-bg flex gap-10px items-center">
                              <span className="w-px-40px t-11px c-muted">After</span>
                              <span className="t-22px" style={{ fontFamily: `'${cmt.aFont}', sans-serif`, letterSpacing: cmt.aTrack }}>{vm.wordUpper}</span>
                            </div>
                          </div>
                        )}
                        {cmt.isImages && (
                          <div className="flex col gap-12px">
                            {cmt.swaps.map(([before, after]) => (
                              <div key={before} className="swap-images">
                                <SwapImage state="Before" label={before} />
                                <SwapImage state="After" label={after} />
                              </div>
                            ))}
                          </div>
                        )}
                        {cmt.isType && (
                          <div className="flex col gap-12px">
                            {cmt.typeRows.map(([state, [display, body]]) => (
                              <div key={state} className="flex col gap-4px">
                                <span className="t-11px c-muted">{state}: {display} with {body}</span>
                                <span className="t-20px w-600 lh-1_2" style={{ fontFamily: `'${display}', sans-serif` }}>{cmt.sample[0]}</span>
                                <span className="t-14px lh-1_45" style={{ fontFamily: `'${body}', sans-serif` }}>{cmt.sample[1]}</span>
                              </div>
                            ))}
                          </div>
                        )}
                        <div className="flex gap-8px">
                          <button className="p-8px-14px r-pill bd-0 bg-action c-bg t-13px w-600" type="button" onClick={cmt.accept}>Accept and lock</button>
                          <button className="p-8px-14px r-pill bd-1px-solid-grey-1 bg-bg t-13px" type="button" onClick={cmt.reject}>Reject</button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </Fragment>
            ))}
          </div>
          <div className="bd-t-1px-solid-divider p-12px-18px-16px flex col gap-8px">
            {vm.hasDraftItems && (
              <div className="flex gap-6px wrap">
                {vm.draftItems.map((di, i_) => (
                  <Fragment key={i_}>
                    <span className="flex gap-4px items-center t-12px p-3px-4px-3px-10px bg-bg r-pill bd-1px-solid-grey-1">{di.label}<button className="w-px-18px h-18px r-50pct bd-0 bg-transparent p-0 flex items-center justify-center" type="button" onClick={di.remove} aria-label={di.aria}><svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button></span>
                  </Fragment>
                ))}
              </div>
            )}
            {vm.noDraftItems && (
              <span className="t-12px c-muted">No pieces added yet. Click something on the moodboard.</span>
            )}
            <textarea ref={input} className="p-10px r-8px bd-1px-solid-line bg-bg resize-vertical" value={vm.draft.text} onChange={vm.setDraft} rows="3" aria-label="Describe the edit" placeholder="Describe the edit, for example: make this warmer" />
            <div className="flex gap-8px justify-flex-end">
              <button className="p-8px-14px r-pill bd-1px-solid-grey-1 bg-bg t-13px" type="button" onClick={vm.cancelDraft}>Clear</button>
              <button className="p-8px-16px r-pill bd-0 c-bg t-13px w-600" type="button" onClick={vm.postComment} style={{ background: vm.sendBg }}>Send</button>
            </div>
          </div>
        </aside>
      )}
    </>
  );
}
