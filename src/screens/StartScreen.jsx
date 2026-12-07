import { useState } from "react";
import OnboardSidebar from "./OnboardSidebar.jsx";
import uploadCloud from "../assets/upload-cloud.svg";
import chevronLeft from "../assets/chevron-left.svg";
import chevronRight from "../assets/chevron-right.svg";

// Layout follows the "Onboarding · Start" frame in the V1 Happy Path Figma page.
export default function StartScreen({ vm }) {
  const m = vm.mat;
  // Skipping is a box to tick, so Next with nothing added isn't the default.
  const [skip, setSkip] = useState(false);

  return (
    <div className="onboard-layout">
      <OnboardSidebar onLogoClick={vm.inProject ? vm.toProjects : undefined} email={vm.userEmail} />

      <div className="onboard-content">
        <div className="onboard-content__body">
          <div className="onboard-content__head">
            <h1 className="onboard-content__title">Input project context</h1>
            <p className="onboard-content__intro">
              Add anything you already have: decks, notes, logos. We read it and fill in what we can.{" "}
              <strong>Have a Claude chat with context? </strong>
              <button className="onboard-copy-prompt" type="button" onClick={m.copyPrompt}>Copy a prompt</button>
              <strong> for Claude and paste output below</strong>
            </p>
          </div>

          <div className="onboard-fields">
            <label className="onboard-dropzone" onDrop={m.onDrop} onDragOver={m.onDragOver} aria-disabled={m.working || undefined}>
              <input className="dropzone__input" type="file" multiple accept={m.accept} onChange={m.onPick} disabled={m.working || !m.canFill} aria-describedby="upload-types" />
              <div className="onboard-dropzone__icon" aria-hidden="true">
                <img src={uploadCloud} width="20" height="20" alt="" />
              </div>
              <div className="onboard-dropzone__content">
                <div className="onboard-dropzone__action">
                  <span className="onboard-dropzone__cta">Click to upload</span>
                  <span className="onboard-dropzone__drag">or drag and drop</span>
                </div>
                <span className="onboard-dropzone__hint" id="upload-types">PDF, PNG, JPG, PowerPoint or Word. Up to 10 files, 25 MB each.</span>
              </div>
            </label>

            {m.hasFiles && (
              <ul className="file-chips w-px-100pct">
                {m.files.map((a) => (
                  <li key={a.id} className="file-chip">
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

            <div className="onboard-textarea-wrap">
              <label className="onboard-textarea-label" htmlFor="claude-ctx">
                Claude output or context
              </label>
              <textarea
                id="claude-ctx"
                className="onboard-textarea"
                value={m.text}
                onChange={m.setText}
                placeholder="Paste claude output or any additional context here"
              />
            </div>

            <label className="flex items-center gap-8px t-14px w-px-100pct">
              <input type="checkbox" checked={skip} onChange={(e) => setSkip(e.target.checked)} />
              I have nothing to add. I'll fill out the form myself.
            </label>

            {!m.canFill && (
              <p className="upload__note w-px-100pct" role="note">Filling the brief from materials works on the hosted version of KAI. Here you can tick the box and fill it in yourself.</p>
            )}
            {m.status && <p className="upload__status w-px-100pct" role="status" aria-live="polite">{m.status}</p>}
            {m.error && <p className="upload__error w-px-100pct" role="alert">{m.error}</p>}
          </div>
        </div>

        <div className="onboard-footer">
          <button className="onboard-btn-back" type="button" onClick={vm.toProjects}>
            <img src={chevronLeft} width="16" height="16" alt="" aria-hidden="true" />
            Back
          </button>
          <button className="onboard-btn-next" type="button" onClick={skip ? vm.toBrief : m.fill} disabled={m.working || !(skip || m.canRun)}>
            Next
            <img src={chevronRight} width="16" height="16" alt="" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
