import { useEffect, useState } from "react";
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
                Generate directions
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
