import sidebarBlob from "../assets/welcome/sidebar-blob.svg";
import logoMark from "../assets/welcome/logo-mark.svg";
import stepIconCurrent from "../assets/welcome/step-icon-current.svg";
import stepIconIncomplete from "../assets/welcome/step-base.svg";

const STEPS = [
  { label: "Onboarding", sub: "Fill in any existing context we might need" },
  { label: "General", sub: "Name, stage and what the company does" },
  { label: "Branding", sub: "Visual direction and references" },
  { label: "Audience", sub: "Who you're building for" },
  { label: "Voice", sub: "How the brand should sound and feel" },
  { label: "Review", sub: "Final review" },
];

function Step({ step }) {
  const inner = (
    <>
      <div className="onboard-step__connector-wrap">
        <span className="onboard-step__icon-slot">
          <img
            className={`onboard-step__icon${step.current ? " onboard-step__icon--current" : ""}`}
            src={step.current ? stepIconCurrent : stepIconIncomplete}
            alt=""
          />
        </span>
        <div className="onboard-step__connector-line" aria-hidden="true" />
      </div>
      <div className="onboard-step__text">
        <span className={`onboard-step__label${step.current ? " onboard-step__label--current" : ""}`}>
          {step.label}
        </span>
        <span className={`onboard-step__sub${step.current ? " onboard-step__sub--current" : ""}`}>
          {step.sub}
        </span>
      </div>
    </>
  );

  if (step.onClick) {
    return (
      <button className="onboard-step onboard-step--btn" type="button" aria-current={step.current ? "step" : undefined} onClick={step.onClick}>
        {inner}
      </button>
    );
  }

  return (
    <div className="onboard-step" aria-current={step.current ? "step" : undefined}>
      {inner}
    </div>
  );
}

export default function OnboardSidebar({ onLogoClick, currentStepIndex = 0, steps }) {
  const logo = (
    <>
      <img className="onboard-logo__mark" src={logoMark} alt="" />
      <span className="onboard-logo__word">KAI</span>
    </>
  );

  return (
    <aside className="onboard-sidebar">
      <img className="onboard-sidebar__blob" src={sidebarBlob} alt="" aria-hidden="true" />
      <div className="onboard-sidebar__body">
        {onLogoClick ? (
          <button className="onboard-logo" type="button" onClick={onLogoClick} aria-label="Your projects">
            {logo}
          </button>
        ) : (
          <span className="onboard-logo" role="img" aria-label="KAI">
            {logo}
          </span>
        )}
        <nav className="onboard-steps" aria-label="Onboarding progress">
          {STEPS.slice(0, 2).map((step, i) => (
            <Step key={step.label} step={{ ...step, current: i === currentStepIndex, onClick: steps?.[i - 1]?.pick }} />
          ))}
          <div className="onboard-steps__group">
            {STEPS.slice(2).map((step, i) => (
              <Step key={step.label} step={{ ...step, current: (i + 2) === currentStepIndex, onClick: steps?.[i + 1]?.pick }} />
            ))}
          </div>
        </nav>
      </div>
    </aside>
  );
}
