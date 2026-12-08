import { Fragment } from "react";
import DeckPreview from "./DeckPreview.jsx";
import PieceActions from "./PieceActions.jsx";
import RefImage from "./RefImage.jsx";

export default function Moodboard({ vm }) {
  const optLabel = vm.optTabs?.find((t) => t.on)?.label ?? "";
  return (
    <section id="sec-mood" aria-labelledby="mb-h" className="flex col gap-24px smt-16px">
      <div className="flex col gap-12px">
        {vm.cur.recommended && (
          <span className="mb-badge-rec">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l1.8 4.6L18.5 9l-4.7 1.6L12 15l-1.8-4.4L5.5 9l4.7-1.4z" /></svg>
            AI Recommended
          </span>
        )}
        <div className="flex justify-space-between items-flex-start gap-16px wrap">
          <h1 className="mb-heading" id="mb-h">{optLabel}{vm.cur.title ? `: ${vm.cur.title}` : ""}</h1>
          <div className="flex gap-12px items-center flex-none">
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
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 4v7h-7" /></svg>
                Regenerate
              </button>
            )}
          </div>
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
        <div className="tile word-box relative gc-span-2 p-18px flex col justify-center items-center gap-4px" style={{ background: vm.cur.surface }}>
          {vm.cmode && (
            <button className="pick" type="button" onClick={vm.pins.word} aria-pressed={vm.pinSel.word} aria-label="Add to the AI edit" />
          )}<PieceActions vm={vm} piece={vm.pieces.word} />
          <span className="t-12px" style={{ color: vm.cur.primary }}>{vm.cur.wordFont}</span>
          <span className="t-52px lh-1" style={{ fontFamily: `'${vm.cur.wordFont}', sans-serif`, letterSpacing: vm.cur.trackPx, color: vm.cur.primary, ...vm.wordFit(52, vm.cur.trackPx) }}>{vm.wordUpper}</span>
        </div>
        <div className="tile relative bg-track p-16px flex items-flex-end t-12px c-ink-2">{vm.cmode && (<button className="pick" type="button" onClick={vm.pins.img0} aria-pressed={vm.pinSel.img0} aria-label="Add to the AI edit" />)}<PieceActions vm={vm} piece={vm.pieces.img0} /><RefImage label={vm.cur.img0} /></div>
        <div className="tile relative bg-line p-16px flex items-flex-end t-12px c-ink-2">{vm.cmode && (<button className="pick" type="button" onClick={vm.pins.img1} aria-pressed={vm.pinSel.img1} aria-label="Add to the AI edit" />)}<PieceActions vm={vm} piece={vm.pieces.img1} /><RefImage label={vm.cur.img1} /></div>
        <div className="tile relative gc-span-2 gr-span-2 p-22px flex col justify-space-between" style={{ background: vm.cur.deep, color: vm.cur.accentText }}>
          {vm.cmode && (
            <button className="pick" type="button" onClick={vm.pins.typeDisplay} aria-pressed={vm.pinSel.typeDisplay} aria-label="Add to the AI edit" />
          )}<PieceActions vm={vm} piece={vm.pieces.typeDisplay} />
          <span className="flex col gap-4px">
            <span className="t-11px ls-0_06em">HEADER</span>
            <span className="t-30px w-600" style={{ fontFamily: `'${vm.cur.display}', sans-serif` }}>{vm.cur.display}</span>
            <span className="t-17px" style={{ fontFamily: `'${vm.cur.display}', sans-serif` }}>ABCDEFGHIJKLMNOPQRSTUVWXYZ</span>
          </span>
          <span className="flex col gap-4px">
            <span className="t-11px ls-0_06em">BODY</span>
            <span className="t-17px" style={{ fontFamily: `'${vm.cur.body}', sans-serif` }}>{vm.cur.body} · abcdefghijklmnopqrstuvwxyz</span>
          </span>
        </div>
        <div className="tile relative gc-span-2 gr-span-2 p-14px flex gap-10px brand-ui" style={{ background: vm.cur.light, fontFamily: `'${vm.cur.body}', sans-serif` }}>
          {vm.cmode && (
            <button className="pick" type="button" onClick={vm.pins.preview} aria-pressed={vm.pinSel.preview} aria-label="Add to the AI edit" />
          )}<PieceActions vm={vm} piece={vm.pieces.preview} />
          <span className="w-px-70px r-6px flex-none" style={{ background: vm.cur.surface }} />
          <span className="flex-1 flex col gap-8px minw-0">
            <span className="flex justify-space-between items-center">
              <span className="t-13px w-600" style={{ color: vm.cur.ink }}>Dashboard</span>
              <span className="t-11px p-4px-8px r-5px c-bg" style={{ background: vm.cur.ui }}>New report</span>
            </span>
            <span className="flex gap-6px">
              <span className="flex-1 h-44px r-5px" style={{ background: vm.cur.surface }} />
              <span className="flex-1 h-44px r-5px" style={{ background: vm.cur.primary }} />
              <span className="flex-1 h-44px r-5px" style={{ background: vm.cur.surface }} />
            </span>
            <span className="flex-1 r-6px flex items-flex-end gap-6px p-8px" style={{ background: vm.cur.card }}>
              {vm.bars.map((bar, i_) => (
                <Fragment key={i_}>
                  <span className="flex-1 r-2px" style={{ height: bar.h, background: bar.c }} />
                </Fragment>
              ))}
            </span>
          </span>
        </div>
        <div className="tile swatches gc-span-2 bg-transparent">
          {vm.cur.colors.map((c) => (
            <div key={c.role} className="swatch" tabIndex={vm.presenting ? undefined : 0} style={{ flex: c.ratio, background: c.show, color: c.label }}>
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
        <div className="tile relative p-16px flex col justify-center gap-10px items-flex-start brand-ui" style={{ background: vm.cur.surface }}>
          {vm.cmode && (
            <button className="pick" type="button" onClick={vm.pins.ui} aria-pressed={vm.pinSel.ui} aria-label="Add to the AI edit" />
          )}<PieceActions vm={vm} piece={vm.pieces.ui} />
          <span className="t-12px" style={{ color: vm.cur.ink }}>UI primary</span>
          <span className="p-9px-14px r-6px c-bg t-13px w-600" style={{ background: vm.cur.ui }}>Button</span>
          <span className="t-12px" style={{ color: vm.cur.ink }}>{vm.cur.uiRatio}:1 with white text</span>
        </div>
        <div className="tile relative p-16px flex col justify-center gap-6px bg-bg bd-1px-solid-grey-2">
          {vm.cmode && (
            <button className="pick" type="button" onClick={vm.pins.voiceTone} aria-pressed={vm.pinSel.voiceTone} aria-label="Add to the AI edit" />
          )}<PieceActions vm={vm} piece={vm.pieces.voiceTone} />
          {vm.cur.tone.map((tn, i_) => (
            <Fragment key={i_}>
              <span className="t-14px"><strong>{tn.yes}</strong>, not {tn.no}</span>
            </Fragment>
          ))}
        </div>
        <div className={`tile relative gr-span-2 bg-line p-16px flex items-flex-end t-12px c-ink-2${vm.presenting ? " gc-span-2" : ""}`}>{vm.cmode && (<button className="pick" type="button" onClick={vm.pins.img2} aria-pressed={vm.pinSel.img2} aria-label="Add to the AI edit" />)}<PieceActions vm={vm} piece={vm.pieces.img2} /><RefImage label={vm.cur.img2} /></div>
        <div className={`tile relative gr-span-2 bg-track p-16px flex items-flex-end t-12px c-ink-2${vm.presenting ? " gc-span-2" : ""}`}>{vm.cmode && (<button className="pick" type="button" onClick={vm.pins.img3} aria-pressed={vm.pinSel.img3} aria-label="Add to the AI edit" />)}<PieceActions vm={vm} piece={vm.pieces.img3} /><RefImage label={vm.cur.img3} /></div>
      </div>
      <p className="m-0 t-13px lh-1_5 c-ink-2"><strong>Brief:</strong> {vm.briefDesc} <strong>Core problem:</strong> {vm.briefProblem}</p>
      {!vm.presenting && <DeckPreview vm={vm} />}
    </section>
  );
}
