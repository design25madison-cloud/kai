import DeckPreview from "./DeckPreview.jsx";
import PieceActions from "./PieceActions.jsx";
import RefImage from "./RefImage.jsx";

export default function Moodboard({ vm }) {
  // cur.title already reads "Option 1: Name" ("Your mix" for the custom direction).
  const heading = vm.cur.title || (vm.optTabs?.find((t) => t.on)?.label ?? "");
  return (
    <section id="sec-mood" aria-labelledby="mb-h" className="flex col gap-24px smt-16px">
      <div className="flex col gap-12px">
        <div className="flex justify-space-between items-flex-start gap-16px wrap">
          {/* The badge sits beside the heading, not above it, so the page doesn't shift between options. */}
          <div className="flex items-center gap-12px wrap">
            <h1 className="mb-heading" id="mb-h">{heading}</h1>
            {vm.cur.recommended && (
              <span className="mb-badge-rec">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.33" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 1.17 6.24 4.2c-.15.6-.22.89-.38 1.13a1.75 1.75 0 0 1-.53.53c-.24.16-.54.23-1.13.38L1.17 7l3.03.76c.6.15.89.22 1.13.38.21.13.4.32.53.53.16.24.23.54.38 1.13L7 12.83l.76-3.03c.15-.6.22-.89.38-1.13.13-.21.32-.4.53-.53.24-.16.54-.23 1.13-.38L12.83 7 9.8 6.24c-.6-.15-.89-.22-1.13-.38a1.75 1.75 0 0 1-.53-.53c-.16-.24-.23-.54-.38-1.13z" /></svg>
                AI Recommended
              </span>
            )}
          </div>
          {/* The meeting screen shows this moodboard too: no page tools while presenting. */}
          {!vm.presenting && <div className="flex gap-12px items-center flex-none">
            <button className="mb-action-btn" type="button" onClick={vm.toggleCmode} aria-pressed={vm.cmode}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" /></svg>
              {vm.cmodeLabel}
            </button>
            {vm.isDir && (
              <button className="mb-action-btn" type="button" onClick={vm.toggleDark} aria-pressed={vm.darkPrev} title="Shows the moodboard and deck thumbnails on dark.">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></svg>
                Dark preview
              </button>
            )}
            {vm.isDir && (
              <button className="mb-action-btn" type="button" onClick={vm.regenAll}>
                <svg className="regen-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 4v7h-7" /></svg>
                Regenerate
              </button>
            )}
          </div>}
        </div>
        {vm.cur.reason && (
          <div className="flex col gap-8px">
            <p className="m-0 t-16px lh-1_5">{vm.cur.reason}</p>
            {vm.cur.match?.length > 0 && (
              <div className="flex gap-8px items-center wrap">
                <span className="t-14px c-muted">{vm.matchLabel}</span>
                {vm.cur.match.map((m, i_) => (
                  <span key={i_} className="mb-match-pill">{m}</span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      <div className="bento moodboard-bento r-14px" style={{ padding: vm.bentoPad, background: vm.bentoBg }}>
        <div className="tile word-box mb-word relative gc-span-2 flex col justify-center items-center" style={{ background: vm.cur.surface }}>
          {vm.cmode && (
            <button className="pick" type="button" onClick={vm.pins.word} aria-pressed={vm.pinSel.word} aria-label="Add to the AI edit" />
          )}<PieceActions vm={vm} piece={vm.pieces.word} />
          <span className="mb-word__label" style={{ color: vm.cur.primary }}>{vm.cur.wordFont}</span>
          <span className="mb-word__mark" style={{ fontFamily: `'${vm.cur.wordFont}', sans-serif`, color: vm.cur.primary, ...vm.wordFit(60, vm.cur.trackPx) }}>{vm.wordUpper}</span>
        </div>
        <div className="tile relative bg-track p-16px flex items-flex-end t-12px c-ink-2">{vm.cmode && (<button className="pick" type="button" onClick={vm.pins.img0} aria-pressed={vm.pinSel.img0} aria-label="Add to the AI edit" />)}<PieceActions vm={vm} piece={vm.pieces.img0} /><RefImage label={vm.cur.img0} /></div>
        <div className="tile relative bg-line p-16px flex items-flex-end t-12px c-ink-2">{vm.cmode && (<button className="pick" type="button" onClick={vm.pins.img1} aria-pressed={vm.pinSel.img1} aria-label="Add to the AI edit" />)}<PieceActions vm={vm} piece={vm.pieces.img1} /><RefImage label={vm.cur.img1} /></div>
        <div className="tile mb-type relative gc-span-2 gr-span-2 flex col justify-space-between" style={{ background: vm.cur.deep, color: vm.cur.accentText }}>
          {vm.cmode && (
            <button className="pick" type="button" onClick={vm.pins.typeDisplay} aria-pressed={vm.pinSel.typeDisplay} aria-label="Add to the AI edit" />
          )}<PieceActions vm={vm} piece={vm.pieces.typeDisplay} />
          <span className="flex col gap-4px">
            <span className="mb-type__label">HEADER</span>
            <span className="mb-type__display" style={{ fontFamily: `'${vm.cur.display}', sans-serif` }}>{vm.cur.display}</span>
            <span className="mb-type__sample" style={{ fontFamily: `'${vm.cur.display}', sans-serif` }}>ABCDEFGHIJKLMNOPQRSTUVWXYZ</span>
          </span>
          <span className="flex col gap-4px">
            <span className="mb-type__label">BODY</span>
            <span className="mb-type__sample" style={{ fontFamily: `'${vm.cur.body}', sans-serif` }}>{vm.cur.body} · abcdefghijklmnopqrstuvwxyz</span>
          </span>
        </div>
        <div className="tile mb-dash relative gc-span-2 gr-span-2 flex brand-ui" style={{ background: vm.cur.light, fontFamily: `'${vm.cur.body}', sans-serif` }}>
          {vm.cmode && (
            <button className="pick" type="button" onClick={vm.pins.preview} aria-pressed={vm.pinSel.preview} aria-label="Add to the AI edit" />
          )}<PieceActions vm={vm} piece={vm.pieces.preview} />
          <span className="mb-dash__nav" style={{ background: vm.cur.surface }} />
          <span className="mb-dash__main">
            <span className="flex justify-space-between items-center">
              <span className="mb-dash__title" style={{ color: vm.cur.ink }}>Dashboard</span>
              <span className="mb-dash__btn" style={{ background: vm.cur.ui }}>New report</span>
            </span>
            <span className="mb-dash__stats">
              <span style={{ background: vm.cur.surface }} />
              <span style={{ background: vm.cur.primary }} />
              <span style={{ background: vm.cur.surface }} />
            </span>
            <span className="mb-dash__chart" style={{ background: vm.cur.card }}>
              {vm.bars.map((bar, i_) => (
                <span key={i_} style={{ height: bar.h, background: bar.c }} />
              ))}
            </span>
          </span>
        </div>
        <div className="tile swatches gc-span-2 bg-transparent">
          {vm.cur.colors.map((c) => (
            <div key={c.role} className="swatch" tabIndex={vm.presenting ? undefined : 0} style={{ background: c.show, color: c.label }}>
              {vm.cmode && (
                <button className="pick" type="button" onClick={c.pinC} aria-pressed={c.picked} aria-label={c.pinAria} />
              )}
              {c.locked && (
                <span className="piece-badge" title="Locked">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <rect x="5" y="11" width="14" height="10" rx="2" />
                    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                  </svg>
                </span>
              )}
              <span className="swatch__hex">{c.show}</span>
              {!vm.cmode && !vm.presenting && (
                <div className="swatch__panel">
                  <input value={c.text} onChange={c.setHex} aria-label={c.aria} spellCheck="false" maxLength={7} />
                  <button className="piece-action" type="button" onClick={c.toggleLock} aria-pressed={c.locked} aria-label={c.lockAria}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                      <rect x="5" y="11" width="14" height="10" rx="2" />
                      <path d={c.shackle} />
                    </svg>
                    {c.locked ? "Locked" : "Lock"}
                  </button>
                  <button className="piece-action" type="button" onClick={c.pinC} aria-label={c.pinAria}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M4 5h16v11H9l-5 4z" />
                    </svg>
                    AI edit
                  </button>
                  {vm.avoidColors.some((a) => a.hex.toUpperCase() === c.show.toUpperCase()) && <span className="swatch__warn">On your avoid list</span>}
                </div>
              )}
            </div>
          ))}
        </div>
        {/* The wordmark on the deep color. Display only: edits happen on the light wordmark above. */}
        <div className="tile word-box mb-word relative gc-span-2 flex col justify-center items-center" style={{ background: vm.cur.deep }}>
          <span className="mb-word__label" style={{ color: vm.cur.surface }}>{vm.cur.wordFont}</span>
          <span className="mb-word__mark" style={{ fontFamily: `'${vm.cur.wordFont}', sans-serif`, color: vm.cur.surface, ...vm.wordFit(60, vm.cur.trackPx) }}>{vm.wordUpper}</span>
        </div>
      </div>
      {!vm.presenting && <DeckPreview vm={vm} />}
    </section>
  );
}
