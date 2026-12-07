import logoMark from "../assets/welcome/logo-mark.svg";
import stepIconCurrent from "../assets/welcome/step-icon-current.svg";
import stepIconIncomplete from "../assets/welcome/step-base.svg";
import reverseLeft from "../assets/welcome/reverse-left.svg";
import stepCheck from "../assets/welcome/step-check.svg";

const STEPS = [
  { label: "Onboarding", sub: "Fill in any existing context we might need" },
  { label: "General", sub: "Name, stage and what the company does" },
  { label: "Branding", sub: "Visual direction and references" },
  { label: "Audience", sub: "Who you're building for" },
  { label: "Voice", sub: "How the brand should sound and feel" },
  { label: "Review", sub: "Final review" },
];

function Step({ label, sub, isCurrent, isComplete, isLast, onClick }) {
  const inner = (
    <>
      <div className="onboard-step__connector-wrap">
        <span className="onboard-step__icon-slot">
          {isComplete ? (
            <span className="onboard-step__check">
              <img src={stepCheck} width="12" height="12" alt="" />
            </span>
          ) : (
            <img
              className="onboard-step__icon"
              src={isCurrent ? stepIconCurrent : stepIconIncomplete}
              width="24"
              height="24"
              alt=""
            />
          )}
        </span>
        {!isLast && <div className={`onboard-step__connector-line${isComplete ? " onboard-step__connector-line--complete" : ""}`} aria-hidden="true" />}
      </div>
      <div className="onboard-step__text">
        <span className={`onboard-step__label${isCurrent ? " onboard-step__label--current" : ""}${isComplete ? " onboard-step__label--complete" : ""}`}>
          {label}
          {isComplete && <span className="visually-hidden"> (done)</span>}
        </span>
        <span className={`onboard-step__sub${isCurrent ? " onboard-step__sub--current" : ""}${isComplete ? " onboard-step__sub--complete" : ""}`}>
          {sub}
        </span>
      </div>
    </>
  );

  if (onClick) {
    return (
      <button
        className="onboard-step onboard-step--btn"
        type="button"
        aria-current={isCurrent ? "step" : undefined}
        onClick={onClick}
      >
        {inner}
      </button>
    );
  }

  return (
    <div className="onboard-step" aria-current={isCurrent ? "step" : undefined}>
      {inner}
    </div>
  );
}

export default function OnboardSidebar({ onLogoClick, currentStepIndex = 0, steps, email }) {
  return (
    <aside className="onboard-sidebar">
      <div className="onboard-sidebar__card">
        {/* Top: logo + steps */}
        <div className="onboard-sidebar__nav">
          <div className="onboard-sidebar__header">
            <span className="onboard-logo" role="img" aria-label="KAI">
              <img className="onboard-logo__mark" src={logoMark} alt="" />
              <span className="onboard-logo__word">KAI</span>
            </span>
          </div>
          <nav className="onboard-steps" aria-label="Onboarding progress">
            {STEPS.map((step, i) => (
              <Step
                key={step.label}
                label={step.label}
                sub={step.sub}
                isCurrent={i === currentStepIndex}
                isComplete={i < currentStepIndex}
                isLast={i === STEPS.length - 1}
                onClick={i > 0 ? steps?.[i - 1]?.pick : undefined}
              />
            ))}
          </nav>
        </div>

        {/* Footer: back link + account card */}
        <div className="onboard-sidebar__footer">
          {onLogoClick && (
            <nav aria-label="Site navigation">
              <button className="onboard-back-btn" type="button" onClick={onLogoClick}>
                <img src={reverseLeft} width="20" height="20" alt="" aria-hidden="true" />
                Back to my projects
              </button>
            </nav>
          )}
          {email && (
            <div className="onboard-account-card" aria-label="Account">
              <div className="onboard-account-card__avatar" aria-hidden="true">
                <span className="onboard-account-card__initials">{email[0].toUpperCase()}</span>
              </div>
              <div className="onboard-account-card__text">
                <span className="onboard-account-card__name">{email}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
