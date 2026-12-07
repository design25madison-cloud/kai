import { Fragment, useEffect, useState } from "react";
import Breadcrumbs from "./Breadcrumbs.jsx";
import { SaveStatus } from "./ProjectChrome.jsx";
import OnboardSidebar from "./OnboardSidebar.jsx";
import StepBranding from "./StepBranding.jsx";
import StepCustomer from "./StepCustomer.jsx";
import StepTone from "./StepTone.jsx";
import StepGeneral from "./StepGeneral.jsx";
import StepReview from "./StepReview.jsx";
import chevronLeft from "../assets/chevron-left.svg";
import chevronRight from "../assets/chevron-right.svg";

export default function BriefScreen({ vm }) {
  const back = vm.stepNow > 1 ? vm.steps[vm.stepNow - 2].pick : undefined;
  const [confirmStartOver, setConfirmStartOver] = useState(false);
  const [confirmGen, setConfirmGen] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      document.querySelectorAll(".onboard-content textarea").forEach((el) => {
        el.style.height = "auto";
        el.style.height = el.scrollHeight + "px";
      });
    });
    return () => cancelAnimationFrame(raf);
  }, [vm.stepNow]);

  return (
    <div className="onboard-layout">
      {vm.sugCss && <style>{vm.sugCss}</style>}
      <OnboardSidebar currentStepIndex={vm.stepNow} onLogoClick={vm.toProjects} steps={vm.steps} email={vm.userEmail} />

      <div className="onboard-content">
        <div className="onboard-content__body">
          <div className="flex justify-space-between items-center gap-12px wrap">
            <Breadcrumbs items={vm.crumbs} />
            <div className="flex items-center gap-16px">
              <SaveStatus vm={vm} />
              {confirmStartOver ? (
                <div className="flex items-center gap-8px">
                  <span className="t-13px c-ink-2">This will clear all your work.</span>
                  <button className="p-6px-12px r-pill bd-1px-solid-grey-1 bg-bg t-13px" type="button" onClick={() => setConfirmStartOver(false)}>Cancel</button>
                  <button className="p-6px-12px r-pill bd-0 bg-danger c-bg t-13px" type="button" onClick={vm.startOver}>Yes, start over</button>
                </div>
              ) : (
                <button className="p-8px-0 bd-0 bg-none t-13px td-underline c-ink-2" type="button" onClick={() => setConfirmStartOver(true)}>Start over</button>
              )}
            </div>
          </div>

          {vm.voice?.show && (
            <section className="r-12px bd-1px-solid-grey-2 p-18px flex col gap-14px" aria-label="Voice entry">
              {vm.voice.idle && (
                <>
                  <div className="flex gap-16px items-flex-start">
                    <button className="w-px-38px h-38px r-50pct bd-0 bg-action flex items-center justify-center p-0 flex-none" type="button" onClick={vm.startVoice} aria-label={vm.voice.startAria}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="9" y="3" width="6" height="11" rx="3" />
                        <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
                      </svg>
                    </button>
                    <div className="flex-1 minw-0 flex col gap-8px">
                      <span className="t-16px w-600">Talk through the brand</span>
                      <span className="t-15px">You can talk about the branding you are working on and we will auto-populate the fields for you</span>
                    </div>
                  </div>
                </>
              )}
              {vm.voice.rec && (
                <>
                  <div className="flex gap-12px items-center wrap">
                    <span className="flex gap-8px items-center t-14px w-600 flex-1"><span className="w-px-10px h-10px r-50pct bg-danger" />Listening</span>
                    <button className="p-10px-16px r-pill bd-1px-solid-grey-1 bg-bg t-14px" type="button" onClick={vm.cancelVoice}>Cancel</button>
                    <button className="p-10px-16px r-pill bd-0 bg-action c-bg t-14px w-600" type="button" onClick={vm.stopVoice}>Done, fill it in</button>
                  </div>
                  <p className="m-0 minh-48px p-12px t-15px lh-1_5 bg-bg bd-1px-solid-grey-2 r-12px" role="status" aria-live="polite">{vm.voice.live}</p>
                </>
              )}
              {vm.voice.done && (
                <>
                  <div className="flex gap-10px items-center wrap">
                    <span className="t-15px w-600 flex-1 minw-220px">{vm.voice.doneText}</span>
                    <button className="p-8px-14px r-pill bd-1px-solid-grey-1 bg-bg t-13px" type="button" onClick={vm.undoVoice}>Undo</button>
                    <button className="p-8px-14px r-pill bd-1px-solid-grey-1 bg-bg t-13px" type="button" onClick={vm.startVoice}>Talk again</button>
                  </div>
                  <div className="flex gap-6px wrap">
                    {vm.voice.filled.map((fl, i_) => (
                      <Fragment key={i_}>
                        <span className="t-12px p-3px-10px bg-bg r-pill bd-1px-solid-grey-1">{fl.label}</span>
                      </Fragment>
                    ))}
                  </div>
                  <button className="self-flex-start p-2px-0 bd-0 bg-none t-13px td-underline c-ink-2" type="button" onClick={vm.toggleT} aria-expanded={vm.voice.showT}>{vm.voice.tLabel}</button>
                  {vm.voice.showT && (
                    <p className="m-0 p-12px t-14px lh-1_5 bg-bg bd-1px-solid-grey-2 r-12px">{vm.voice.transcript}</p>
                  )}
                </>
              )}
            </section>
          )}

          {vm.isS1 && <StepGeneral vm={vm} />}
          {vm.isS2 && <StepBranding vm={vm} />}
          {vm.isS3 && <StepCustomer vm={vm} />}
          {vm.isS4 && <StepTone vm={vm} />}
          {vm.isS5 && <StepReview vm={vm} />}
        </div>

        <div className="onboard-footer">
          {back ? (
            <button className="onboard-btn-back" type="button" onClick={back}>
              <img src={chevronLeft} width="16" height="16" alt="" aria-hidden="true" />
              Back
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-12px wrap justify-flex-end">
            {vm.isS5 && vm.oldDirs && !confirmGen && (
              <span className="t-13px c-ink-2">Your answers changed since these directions were made. Generate to update them, or see the old ones as they are.</span>
            )}
            {(vm.canReturn || vm.oldDirs) && !confirmGen && (
              <button className="onboard-btn-back" type="button" onClick={vm.backToResults}>{vm.canReturn ? "Back to results" : "See old directions"}</button>
            )}
            {vm.notLast && (
              <button className="onboard-btn-next" type="button" onClick={vm.nextStep}>
                Next
                <img src={chevronRight} width="16" height="16" alt="" aria-hidden="true" />
              </button>
            )}
            {vm.isS5 && !confirmGen && (
              <button className="btn-cta" type="button" onClick={() => vm.genLoses ? setConfirmGen(true) : vm.generate()} disabled={vm.hasMissing} style={{ background: vm.genBg }}>
                Generate direction
              </button>
            )}
            {vm.isS5 && confirmGen && (
              <div className="flex items-center gap-8px">
                <span className="t-13px c-ink-2">This will discard your current refinements.</span>
                {(vm.canReturn || vm.oldDirs) && (
                  <button className="p-6px-12px r-pill bd-1px-solid-grey-1 bg-bg t-13px" type="button" onClick={vm.backToResults}>{vm.canReturn ? "Back to results" : "See old directions"}</button>
                )}
                <button className="p-6px-12px r-pill bd-1px-solid-grey-1 bg-bg t-13px" type="button" onClick={() => setConfirmGen(false)}>Cancel</button>
                <button className="p-6px-12px r-pill bd-0 bg-action c-bg t-13px w-600" type="button" onClick={vm.generate}>Regenerate</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
