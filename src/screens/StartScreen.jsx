import OnboardSidebar from "./OnboardSidebar.jsx";
import uploadCloud from "../assets/upload-cloud.svg";
import chevronLeft from "../assets/chevron-left.svg";
import chevronRight from "../assets/chevron-right.svg";

// Layout follows the "Onboarding · Start" frame in the V1 Happy Path Figma page.
export default function StartScreen({ vm }) {
  const back = vm.crumbs[0]?.go;

  return (
    <div className="onboard-layout">
      <OnboardSidebar onLogoClick={vm.inProject ? vm.toProjects : undefined} />

      {/* Right content */}
      <div className="onboard-content">
        <div className="onboard-content__body">
          {/* Header */}
          <div className="onboard-content__head">
            <h1 className="onboard-content__title">Input project context</h1>
            <p className="onboard-content__intro">
              Add anything you already have: decks, notes, logos. We read it and fill in what we can.{" "}
              <strong>Have a Claude chat with context?{" "}</strong>
              <span className="onboard-copy-prompt">Copy a prompt</span>
              <strong> for Claude and paste output below</strong>
            </p>
          </div>

          {/* Fields */}
          <div className="onboard-fields">
            {/* File upload dropzone */}
            <button className="onboard-dropzone" type="button" onClick={vm.addArts}>
              <div className="onboard-dropzone__icon" aria-hidden="true">
                <img src={uploadCloud} width="20" height="20" alt="" />
              </div>
              <div className="onboard-dropzone__content">
                <div className="onboard-dropzone__action">
                  <span className="onboard-dropzone__cta">Click to upload</span>
                  <span className="onboard-dropzone__drag">or drag and drop</span>
                </div>
                <span className="onboard-dropzone__hint">SVG, PNG, JPG, md, or GIF (max. 800x400px)</span>
              </div>
            </button>

            {/* Uploaded file chips */}
            {vm.hasArts && (
              <ul className="file-chips">
                {vm.arts.map((a) => (
                  <li key={a.name} className="file-chip">
                    {a.name}
                    <button className="file-chip__remove" type="button" onClick={a.remove} aria-label={a.removeAria}>
                      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                        <path d="M6 6l12 12M18 6L6 18" />
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <span className="onboard-or" aria-hidden="true">or</span>

            {/* Claude context textarea */}
            <div className="onboard-textarea-wrap">
              <label className="onboard-textarea-label" htmlFor="claude-ctx">
                Claude output or context
              </label>
              <textarea
                id="claude-ctx"
                className="onboard-textarea"
                value={vm.opinion}
                onChange={vm.setOpinion}
                placeholder="Paste claude output or any additional context here"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="onboard-footer">
          <button className="onboard-btn-back" type="button" onClick={back}>
            <img src={chevronLeft} width="16" height="16" alt="" aria-hidden="true" />
            Back
          </button>
          <button className="onboard-btn-next" type="button" onClick={vm.toBrief}>
            Next
            <img src={chevronRight} width="16" height="16" alt="" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
