import { Fragment } from "react";
import PieceActions, { MixStale } from "./PieceActions.jsx";

export default function TypographySection({ vm }) {
  return (
    <section aria-labelledby="h-type" className="flex col gap-14px smt-16px" id="sec-type">
      <div className="flex justify-space-between items-center gap-12px wrap bd-t-1px-solid-line pt-16px">
        <h2 className="m-0 t-20px w-600 flex gap-10px items-center" id="h-type">5. Typography{vm.sec.type.locked && (<span className="t-12px w-500 p-2px-10px r-9px bg-ink c-bg">Locked</span>)}</h2>
        <div className="flex gap-8px relative wrap">
          <button className="mb-action-btn section-lock" type="button" onClick={vm.sec.type.toggleLock} aria-pressed={vm.sec.type.locked} aria-label={vm.sec.type.lockAria}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d={vm.sec.type.shackle} />
            </svg>
          </button>
          <button className="mb-action-btn" type="button" onClick={vm.sec.type.regen} disabled={vm.sec.type.busy} aria-disabled={vm.sec.type.locked || vm.sec.type.busy}><svg className="regen-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 4v7h-7" /></svg>{vm.sec.type.regenLabel}</button>
          <button className="mb-action-btn" type="button" onClick={vm.sec.type.toggleEdit} aria-pressed={vm.sec.type.editing}>{vm.sec.type.editLabel}</button>
        </div>
      </div>
      <MixStale vm={vm} part="type" />
      {vm.sec.type.busy && <p className="m-0 t-13px c-ink-2" role="status">Asking the AI for a new font pairing. This can take a little while.</p>}
      {vm.cur.pairing && <p className="m-0 t-13px c-ink-2">Pairing: {vm.cur.pairing}</p>}
      {vm.sec.type.editing && (
        <div className="p-16px flex gap-20px wrap bg-bg bd-1px-solid-grey-2 r-12px">
          <div className="flex col gap-6px">
            <label className="t-12px" htmlFor="e-dp">Display face</label>
            <select className="p-10px r-pill bd-1px-solid-grey-2 bg-bg minw-180px" id="e-dp" value={vm.cur.display} onChange={vm.setDisplay}>
              {vm.fonts.map((ft, i_) => (
                <Fragment key={i_}>
                  <option value={ft}>{ft}</option>
                </Fragment>
              ))}
            </select>
          </div>
          <div className="flex col gap-6px">
            <label className="t-12px" htmlFor="e-bd">Body face</label>
            <select className="p-10px r-pill bd-1px-solid-grey-2 bg-bg minw-180px" id="e-bd" value={vm.cur.body} onChange={vm.setBody}>
              {vm.fonts.map((ft, i_) => (
                <Fragment key={i_}>
                  <option value={ft}>{ft}</option>
                </Fragment>
              ))}
            </select>
          </div>
        </div>
      )}
      <div className="two">
        <div className="relative r-10px p-22px flex col gap-8px" style={{ background: vm.cur.deep, color: vm.cur.accentText }}>
          {vm.cmode && (
            <button className="pick" type="button" onClick={vm.pins.typeDisplay} aria-pressed={vm.pinSel.typeDisplay} aria-label="Add the header typeface to the AI edit" />
          )}<PieceActions vm={vm} piece={vm.pieces.typeDisplay} />
          <span className="t-11px ls-0_06em" title={vm.cur.displayPkg}>HEADER · {vm.cur.display}</span>
          <span className="t-34px w-600" style={{ fontFamily: `'${vm.cur.display}', sans-serif` }}>{vm.cur.display}</span>
          <span className="t-18px" style={{ fontFamily: `'${vm.cur.display}', sans-serif` }}>ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789</span>
        </div>
        <div className="relative r-10px p-22px flex col gap-8px" style={{ background: vm.cur.deep, color: vm.cur.accentText }}>
          {vm.cmode && (
            <button className="pick" type="button" onClick={vm.pins.typeBody} aria-pressed={vm.pinSel.typeBody} aria-label="Add the body typeface to the AI edit" />
          )}<PieceActions vm={vm} piece={vm.pieces.typeBody} />
          <span className="t-11px ls-0_06em" title={vm.cur.bodyPkg}>BODY · {vm.cur.body}</span>
          <span className="t-34px" style={{ fontFamily: `'${vm.cur.body}', sans-serif` }}>{vm.cur.body}</span>
          <span className="t-18px" style={{ fontFamily: `'${vm.cur.body}', sans-serif` }}>ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789</span>
        </div>
      </div>
      <div className="r-10px bd-1px-solid-line overfl-auto">
        <div className="minw-560px flex col">
          <div className="grid cols-repeat-4-minmax-0-1fr p-10px-16px t-12px c-muted bd-b-1px-solid-divider">
            <span>Level</span>
            <span>Face</span>
            <span>Size</span>
            <span>Line height</span>
          </div>
          {vm.typeScale.map((ts, i_) => (
            <Fragment key={i_}>
              <div className="grid cols-repeat-4-minmax-0-1fr p-10px-16px items-center bd-b-1px-solid-fill t-14px">
                <span style={{ fontFamily: `'${ts.face}', sans-serif`, fontSize: ts.preview }}>{ts.level}</span>
                <span>{ts.face}</span>
                <span>{ts.size}</span>
                <span>{ts.lh}</span>
              </div>
            </Fragment>
          ))}
        </div>
      </div>
    </section>
  );
}
