import { Fragment } from "react";
import PieceActions, { MixStale } from "./PieceActions.jsx";

export default function VoiceSection({ vm }) {
  return (
    <section aria-labelledby="h-voice" className="flex col gap-24px smt-16px" id="sec-voice">
      <div className="copy-id__head">
        <h2 className="copy-id__title" id="h-voice">Copy identity{vm.sec.voice.locked && (<span className="t-12px w-500 p-2px-10px r-9px bg-ink c-bg">Locked</span>)}</h2>
        <div className="flex gap-8px relative wrap">
          <button className="mb-action-btn copy-id__lock" type="button" onClick={vm.sec.voice.toggleLock} aria-pressed={vm.sec.voice.locked} aria-label={vm.sec.voice.lockAria}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d={vm.sec.voice.shackle} />
            </svg>
          </button>
          <button className="mb-action-btn" type="button" onClick={vm.sec.voice.regen} aria-disabled={vm.sec.voice.locked || vm.sec.voice.busy}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 4v7h-7" /></svg>
            {vm.sec.voice.regenLabel}
          </button>
          <button className="mb-action-btn" type="button" onClick={vm.sec.voice.toggleEdit} aria-pressed={vm.sec.voice.editing}>{vm.sec.voice.editLabel}</button>
        </div>
      </div>
      <p className="copy-id__intro">How the brand sounds in the product. Each trait comes with what it means for the copy, so anyone writing an empty state, an error or a confirmation can check their words against it.</p>
      <MixStale vm={vm} part="voice" />
      {vm.cur.hits.length > 0 && <span className="language-flag">Uses a restricted word: {vm.cur.hits.join(", ")}. Regenerate or edit it.</span>}
      {vm.banned.length > 0 && vm.cur.hits.length === 0 && <span className="language-note">Not used: {vm.banned.join(", ")}</span>}
      <div className="three">
        {vm.cur.tone.map((tn, i_) => (
          <Fragment key={i_}>
            <div className="copy-id__card relative">
              {tn.editing && (
                <>
                  <input className="p-8px r-pill bd-1px-solid-grey-2 t-14px" value={tn.yes} onChange={tn.setYes} aria-label="Tone attribute" placeholder=" " />
                  <input className="p-8px r-pill bd-1px-solid-grey-2 t-14px" value={tn.no} onChange={tn.setNo} aria-label="Not that" placeholder=" " />
                </>
              )}
              <span className="copy-id__trait">{tn.yes}</span>
              {/* tn.how is the AI's guidance for this trait, when it has written one. */}
              <span className="copy-id__how">{tn.how || `Write so it reads as ${tn.yes.toLowerCase()} without tipping into ${tn.no}.`}</span>
            </div>
          </Fragment>
        ))}
      </div>
      <div className="two">
        <div className="copy-id__card relative">
          {vm.cmode && (
            <button className="pick" type="button" onClick={vm.pins.voiceHead} aria-pressed={vm.pinSel.voiceHead} aria-label="Add the sample headline to the AI edit" />
          )}<PieceActions vm={vm} piece={vm.pieces.voiceHead} />
          <span className="t-12px c-muted">Sample headline</span>
          {/* The headline is its own text: editing the words above doesn't rewrite it. */}
          {vm.sec.voice.editing && (
            <input className="p-8px r-pill bd-1px-solid-grey-2 t-14px" value={vm.cur.headline} onChange={vm.cur.setHeadline} aria-label="Sample headline" placeholder=" " />
          )}
          <span className="t-24px w-600 pr-36px" style={{ fontFamily: `'${vm.cur.display}', sans-serif` }}>{vm.cur.headline}</span>
        </div>
        <div className="copy-id__card relative">
          {vm.cmode && (
            <button className="pick" type="button" onClick={vm.pins.voiceTone} aria-pressed={vm.pinSel.voiceTone} aria-label="Add the interface line to the AI edit" />
          )}<PieceActions vm={vm} piece={vm.pieces.voiceTone} />
          <span className="t-12px c-muted">Sample interface line</span>
          <span className="t-18px pr-36px" style={{ fontFamily: `'${vm.cur.body}', sans-serif` }}>{vm.cur.micro}</span>
        </div>
      </div>
    </section>
  );
}
