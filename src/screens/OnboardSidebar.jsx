import logoMark from "../assets/welcome/logo-mark.svg";
import stepIconCurrent from "../assets/welcome/step-icon-current.svg";
import stepIconIncomplete from "../assets/welcome/step-base.svg";
import reverseLeft from "../assets/welcome/reverse-left.svg";
import chevronSelector from "../assets/welcome/chevron-selector-vertical.svg";

const STEPS = [
  { label: "Onboarding", sub: "Fill in any existing context we might need" },
  { label: "General", sub: "Name, stage and what the company does" },
  { label: "Branding", sub: "Visual direction and references" },
  { label: "Audience", sub: "Who you're building for" },
  { label: "Voice", sub: "How the brand should sound and feel" },
  { label: "Review", sub: "Final review" },
];

function Step({ label, sub, isCurrent, isLast, onClick }) {
  const inner = (
    <>
      <div className="onboard-step__connector-wrap">
        <span className="onboard-step__icon-slot">
          <img
            className="onboard-step__icon"
            src={isCurrent ? stepIconCurrent : stepIconIncomplete}
            width="24"
            height="24"
            alt=""
          />
        </span>
        {!isLast && <div className="onboard-step__connector-line" aria-hidden="true" />}
      </div>
      <div className="onboard-step__text">
        <span className={`onboard-step__label${isCurrent ? " onboard-step__label--current" : ""}`}>
          {label}
        </span>
        <span className={`onboard-step__sub${isCurrent ? " onboard-step__sub--current" : ""}`}>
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

export default function OnboardSidebar({ onLogoClick, currentStepIndex = 0, steps }) {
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
          {/* Account card — wire to real user data when available */}
          <div className="onboard-account-card" aria-label="Account">
            <div className="onboard-account-card__avatar" aria-hidden="true">
              <span className="onboard-account-card__initials">O</span>
            </div>
            <div className="onboard-account-card__text">
              <span className="onboard-account-card__name">Olivia Rhye</span>
              <span className="onboard-account-card__email">olivia@untitledui.com</span>
            </div>
            <button className="onboard-account-card__chevron" type="button" aria-label="Account options">
              <img src={chevronSelector} width="16" height="16" alt="" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
