import { Fragment } from "react";

export default function StepTone({ vm }) {
  return (
    <div className="flex col gap-24px" onBlur={vm.trimField}>
      <div className="flex col gap-4px">
        <h2 className="m-0 t-22px w-600">Tone</h2>
      </div>
      <div className="flex col gap-8px">
        <span className="t-13px flex gap-8px items-center">Tone or qualities the name should convey<span className="t-12px c-ink-2">Required</span></span>
        <div className="flex gap-8px wrap">
          {vm.toneChips.map((c, i_) => (
            <Fragment key={i_}>
              <button className="p-8px-14px r-pill bd-1px-solid-grey-1 t-14px" type="button" onClick={c.toggle} aria-pressed={c.on} style={{ background: c.bg, color: c.fg }}>{c.label}</button>
            </Fragment>
          ))}
        </div>
        <div className="flex gap-8px maxw-420px">
          <input className="flex-1 p-10px-12px r-pill bd-1px-solid-grey-2 bg-bg" id="f-toneIn" name="toneIn" value={vm.f.toneIn} onChange={vm.onField} aria-label="Add your own quality" placeholder="Add your own" />
          <button className="p-8px-14px r-pill bd-1px-solid-grey-1 bg-bg t-14px" type="button" onClick={vm.addTone}>Add</button>
        </div>
        {vm.toneHint && <p className="m-0 t-13px c-ink-2">{vm.toneHint}</p>}
      </div>
      <div className="flex col gap-16px">
        <span className="t-13px">Emotional tone</span>
        {vm.sliders.map((sl, i_) => (
          <Fragment key={i_}>
            <div className="flex col gap-4px">
              <input className="w-px-100pct accent-action" type="range" min="0" max="100" name={sl.key} value={sl.val} onChange={vm.onSlider} aria-label={sl.aria} />
              <div className="flex justify-space-between t-12px c-muted">
                <span>{sl.l}</span>
                <span>{sl.r}</span>
              </div>
            </div>
          </Fragment>
        ))}
      </div>
      <div className="flex col gap-8px">
        <label className="t-13px" htmlFor="f-banned">Words we can't use</label>
        <div className="flex gap-8px wrap items-center">
          {vm.bannedChips.map((w) => (
            <span key={w.label} className="file-chip">
              {w.label}
              <button className="file-chip__remove" type="button" onClick={w.remove} aria-label={w.aria}>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </span>
          ))}
          <input className="flex-1 minw-180px p-10px-12px r-pill bd-1px-solid-grey-2 bg-bg" id="f-banned" name="bannedIn" value={vm.f.bannedIn} onChange={vm.onField} onKeyDown={vm.bannedKey} placeholder="Type a word, then Enter" />
          <button className="p-8px-14px r-pill bd-1px-solid-grey-1 bg-bg t-14px" type="button" onClick={vm.addBanned}>Add</button>
        </div>
      </div>
      <div className="flex col gap-16px">
        <span className="t-15px w-600">Product direction</span>
        <div className="two">
          <div className="flex col gap-8px">
            <label className="t-13px" htmlFor="f-val">Primary value delivered</label>
            <input className="p-12px r-pill bd-1px-solid-grey-2 bg-bg" id="f-val" name="value" value={vm.f.value} onChange={vm.onField} placeholder=" " />
          </div>
          <div className="flex col gap-8px">
            <label className="t-13px" htmlFor="f-emo">Secondary or emotional value</label>
            <input className="p-12px r-pill bd-1px-solid-grey-2 bg-bg" id="f-emo" name="emo" value={vm.f.emo} onChange={vm.onField} placeholder=" " />
          </div>
          <div className="flex col gap-8px">
            <label className="t-13px" htmlFor="f-wedge">What feature gets users to try it first</label>
            <input className="p-12px r-pill bd-1px-solid-grey-2 bg-bg" id="f-wedge" name="wedge" value={vm.f.wedge} onChange={vm.onField} placeholder=" " />
          </div>
          <div className="flex col gap-8px">
            <label className="t-13px" htmlFor="f-wedgeWhy">Why it's compelling compared to alternatives</label>
            <input className="p-12px r-pill bd-1px-solid-grey-2 bg-bg" id="f-wedgeWhy" name="wedgeWhy" value={vm.f.wedgeWhy} onChange={vm.onField} placeholder=" " />
          </div>
        </div>
        <div className="flex justify-space-between items-center">
          <label className="t-13px" htmlFor="f-feel">What should this product feel like to use, end to end?</label>
        </div>
        <textarea className="p-12px r-8px bd-1px-solid-grey-2 bg-bg resize-vertical" id="f-feel" name="feel" value={vm.f.feel} onChange={vm.onField} rows="2" placeholder=" " />
        <label className="t-13px" htmlFor="f-diffFeel">What should feel fundamentally different from existing solutions?</label>
        <textarea className="p-12px r-8px bd-1px-solid-grey-2 bg-bg resize-vertical" id="f-diffFeel" name="diffFeel" value={vm.f.diffFeel} onChange={vm.onField} rows="2" placeholder=" " />
      </div>
      <div className="flex col gap-8px">
        <span className="t-13px">High-level workflow</span>
        <div className="three">
          <div className="flex col gap-8px">
            <label className="t-12px c-ink-2" htmlFor="f-wf1">Where the user typically starts</label>
            <input className="p-10px r-pill bd-1px-solid-grey-2 bg-bg" id="f-wf1" name="wfStart" value={vm.f.wfStart} onChange={vm.onField} placeholder=" " />
          </div>
          <div className="flex col gap-8px">
            <label className="t-12px c-ink-2" htmlFor="f-wf2">The aha moment</label>
            <input className="p-10px r-pill bd-1px-solid-grey-2 bg-bg" id="f-wf2" name="wfAha" value={vm.f.wfAha} onChange={vm.onField} placeholder=" " />
          </div>
          <div className="flex col gap-8px">
            <label className="t-12px c-ink-2" htmlFor="f-wf3">What success looks like</label>
            <input className="p-10px r-pill bd-1px-solid-grey-2 bg-bg" id="f-wf3" name="wfSuccess" value={vm.f.wfSuccess} onChange={vm.onField} placeholder=" " />
          </div>
        </div>
        <button className="self-flex-start p-6px-0 bd-0 bg-none t-13px td-underline c-ink-2" type="button" onClick={vm.toggleSig} aria-expanded={vm.sigOpen}>{vm.sigLabel}</button>
        {vm.sigOpen && (
          <div className="two">
            <div className="flex col gap-8px">
              <label className="t-12px c-ink-2" htmlFor="f-sg1">Users' unprompted reactions</label>
              <input className="p-10px r-pill bd-1px-solid-grey-2 bg-bg" id="f-sg1" name="sigReact" value={vm.f.sigReact} onChange={vm.onField} placeholder=" " />
            </div>
            <div className="flex col gap-8px">
              <label className="t-12px c-ink-2" htmlFor="f-sg2">What would feel noticeably easier or faster</label>
              <input className="p-10px r-pill bd-1px-solid-grey-2 bg-bg" id="f-sg2" name="sigEasier" value={vm.f.sigEasier} onChange={vm.onField} placeholder=" " />
            </div>
          </div>
        )}
      </div>
      <div className="flex col gap-16px">
        <span className="t-15px w-600">Links</span>
        <div className="flex col gap-8px">
          <label className="t-13px" htmlFor="f-site">Current website build or workspace</label>
          <input className="p-12px r-pill bd-1px-solid-grey-2 bg-bg" id="f-site" name="site" value={vm.f.site} onChange={vm.onField} placeholder="https://" />
        </div>
      </div>
    </div>
  );
}
