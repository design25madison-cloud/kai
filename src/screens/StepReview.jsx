import checkIcon from "../assets/check-circle-success.svg";
import alertIcon from "../assets/alert-circle-error.svg";
import arrowIcon from "../assets/arrow-right.svg";
import arrowWhiteIcon from "../assets/arrow-right-white.svg";

// Layout follows the "review" frame in the KAI Branding Tool Figma file: one row per step,
// each with a button that opens that step (at its first empty field when something is missing).
export default function StepReview({ vm }) {
  return (
    <div className="gen">
      <h2 className="onboard-content__title">Review</h2>
      <ul className="review-list">
        {vm.reviewSteps.map((st) => (
          <li className={`review-row${st.ok ? "" : " review-row--missing"}`} key={st.name}>
            <span className={`review-row__icon${st.ok ? "" : " review-row__icon--missing"}`}>
              <img src={st.ok ? checkIcon : alertIcon} width="16" height="16" alt="" />
            </span>
            <span className="review-row__name">{st.name}</span>
            <button className={`review-row__btn${st.ok ? "" : " review-row__btn--missing"}`} type="button" onClick={st.go} aria-label={st.aria}>
              {st.label}
              <img src={st.ok ? arrowIcon : arrowWhiteIcon} width="16" height="16" alt="" />
            </button>
          </li>
        ))}
      </ul>
      {/* Upload and material-reading failures land here (not in Figma, which shows no error state). */}
      {vm.mat.error && <p className="upload__error" role="alert">{vm.mat.error}</p>}
    </div>
  );
}
