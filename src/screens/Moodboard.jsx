import DeckPreview from "./DeckPreview.jsx";
import PieceActions from "./PieceActions.jsx";
import RefImage from "./RefImage.jsx";
import starIcon from "../assets/star-05.svg";
import starsIcon from "../assets/stars-02.svg";
import moonIcon from "../assets/moon-01.svg";
import refreshIcon from "../assets/refresh-cw-01.svg";

// Layout follows the moodboard section of the "Results · Direction (Hi-fi)" Figma frame: title row with
// the page tools, the direction's reasoning, then a 4-column bento (wordmark + two photos; type
// specimen + dashboard; swatches + wordmark on dark). UI primary, voice and the other photos have
// their own sections further down the page.

export default function Moodboard({ vm }) {
  return (
    <section id="sec-mood" aria-labelledby="mb-h" className="mood">
      <div className="mood__head">
        {vm.cur.recommended && (
          <span className="mood__rec">
            <img src={starIcon} width="14" height="14" alt="" />
            AI Recommended
          </span>
        )}
        <div className="mood__title-row">
          <h1 className="mood__title" id="mb-h">{vm.cur.title}</h1>
          {!vm.presenting && (
            <div className="mood__tools">
              <button className="mood-btn" type="button" onClick={vm.toggleCmode} aria-pressed={vm.cmode}>
                <img src={starsIcon} width="20" height="20" alt="" />{vm.cmodeLabel}
              </button>
              <button className="mood-btn" type="button" onClick={vm.toggleDark} aria-pressed={vm.darkPrev} title="Shows the moodboard and deck thumbnails on dark. The rest of the page stays light.">
                <img src={moonIcon} width="20" height="20" alt="" />Dark preview
              </button>
              <button className="mood-btn" type="button" onClick={vm.regenAll} aria-label="Regenerate everything unlocked">
                <img src={refreshIcon} width="20" height="20" alt="" />Regenerate
              </button>
            </div>
          )}
        </div>
        <div className="mood__why">
          <p className="mood__reason">{vm.cur.reason}</p>
          {vm.cur.match.length > 0 && (
            <div className="mood__match">
              <span>{vm.matchLabel}</span>
              {vm.cur.match.map((m) => <span className="mood__chip" key={m}>{m}</span>)}
            </div>
          )}
        </div>
      </div>
      <div className="bento mood-grid" style={{ padding: vm.bentoPad, background: vm.bentoBg }}>
        <div className="tile word-box mood-word relative gc-span-2" style={{ background: vm.cur.surface }}>
          {vm.cmode && (
            <button className="pick" type="button" onClick={vm.pins.word} aria-pressed={vm.pinSel.word} aria-label="Add to the AI edit" />
          )}<PieceActions vm={vm} piece={vm.pieces.word} />
          <span className="mood-word__font" style={{ color: vm.cur.primary }}>{vm.cur.wordFont}</span>
          <span className="mood-word__mark" style={{ fontFamily: `'${vm.cur.wordFont}', sans-serif`, letterSpacing: vm.cur.trackPx, color: vm.cur.primary, ...vm.wordFit(60, vm.cur.trackPx) }}>{vm.wordUpper}</span>
        </div>
        <div className="tile mood-img relative bg-track">{vm.cmode && (<button className="pick" type="button" onClick={vm.pins.img0} aria-pressed={vm.pinSel.img0} aria-label="Add to the AI edit" />)}<PieceActions vm={vm} piece={vm.pieces.img0} /><RefImage label={vm.cur.img0} /></div>
        <div className="tile mood-img relative bg-line">{vm.cmode && (<button className="pick" type="button" onClick={vm.pins.img1} aria-pressed={vm.pinSel.img1} aria-label="Add to the AI edit" />)}<PieceActions vm={vm} piece={vm.pieces.img1} /><RefImage label={vm.cur.img1} /></div>
        <div className="tile mood-type relative gc-span-2 gr-span-2" style={{ background: vm.cur.deep, color: vm.cur.accentText }}>
          {vm.cmode && (
            <button className="pick" type="button" onClick={vm.pins.typeDisplay} aria-pressed={vm.pinSel.typeDisplay} aria-label="Add to the AI edit" />
          )}<PieceActions vm={vm} piece={vm.pieces.typeDisplay} />
          <span className="mood-type__group">
            <span className="mood-type__label">HEADER</span>
            <span className="mood-type__display" style={{ fontFamily: `'${vm.cur.display}', sans-serif` }}>{vm.cur.display}</span>
            <span className="mood-type__sample" style={{ fontFamily: `'${vm.cur.display}', sans-serif` }}>ABCDEFGHIJKLMNOPQRSTUVWXYZ</span>
          </span>
          <span className="mood-type__group">
            <span className="mood-type__label">BODY</span>
            <span className="mood-type__sample" style={{ fontFamily: `'${vm.cur.body}', sans-serif` }}>{vm.cur.body} · abcdefghijklmnopqrstuvwxyz</span>
          </span>
        </div>
        <div className="tile mood-dash relative gc-span-2 gr-span-2 brand-ui" style={{ background: vm.cur.light, fontFamily: `'${vm.cur.body}', sans-serif` }}>
          {vm.cmode && (
            <button className="pick" type="button" onClick={vm.pins.preview} aria-pressed={vm.pinSel.preview} aria-label="Add to the AI edit" />
          )}<PieceActions vm={vm} piece={vm.pieces.preview} />
          <span className="mood-dash__nav" style={{ background: vm.cur.surface }} />
          <span className="mood-dash__main">
            <span className="mood-dash__top">
              <span className="mood-dash__title" style={{ color: vm.cur.ink }}>Dashboard</span>
              <span className="mood-dash__cta" style={{ background: vm.cur.ui }}>New report</span>
            </span>
            <span className="mood-dash__stats">
              <span style={{ background: vm.cur.surface }} />
              <span style={{ background: vm.cur.primary }} />
              <span style={{ background: vm.cur.surface }} />
            </span>
            <span className="mood-dash__chart" style={{ background: vm.cur.card }}>
              {vm.bars.map((bar, i_) => <span key={i_} style={{ height: bar.h, background: bar.c }} />)}
            </span>
          </span>
        </div>
        <div className="tile swatches mood-swatches gc-span-2 bg-transparent">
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
        {/* The wordmark again on the deepest color, so both light and dark use show at a glance. */}
        <div className="tile word-box mood-word relative gc-span-2" style={{ background: vm.cur.deep }}>
          {vm.cmode && (
            <button className="pick" type="button" onClick={vm.pins.word} aria-pressed={vm.pinSel.word} aria-label="Add to the AI edit" />
          )}
          <span className="mood-word__font" style={{ color: vm.cur.surface }}>{vm.cur.wordFont}</span>
          <span className="mood-word__mark" style={{ fontFamily: `'${vm.cur.wordFont}', sans-serif`, letterSpacing: vm.cur.trackPx, color: vm.cur.surface, ...vm.wordFit(60, vm.cur.trackPx) }}>{vm.wordUpper}</span>
        </div>
      </div>
      {!vm.presenting && <DeckPreview vm={vm} />}
    </section>
  );
}
