import { useState } from "react";
import Breadcrumbs from "./Breadcrumbs.jsx";
import { HomeLogo } from "./ProjectChrome.jsx";

// Layout follows the "Onboarding · Start" frame in the V1 Happy Path Figma page.
export default function StartScreen({ vm }) {
  const m = vm.mat;
  // Skipping is a box to tick, so Continue with nothing added isn't the default.
  const [skip, setSkip] = useState(false);
  return (
    <div className="upload flow-page">
      <HomeLogo vm={vm} className="page-logo" />
      <Breadcrumbs items={[{ label: "Your projects", go: vm.toProjects }, ...vm.crumbs]} />
      <div className="upload__head">
        <h1 className="upload__title">Let's get started</h1>
        <p className="upload__intro">Give us what you know about the brand. We read it and fill in what we can.</p>
      </div>
      <section className="upload__part" aria-labelledby="start-upload">
        <h2 id="start-upload">1. Upload materials</h2>
        <p>Add anything you already have: decks, notes, logos.</p>
      <div className="upload__files">
        <label className="dropzone" onDrop={m.onDrop} onDragOver={m.onDragOver} aria-disabled={m.working || !m.canFill}>
          <input className="dropzone__input" type="file" multiple accept={m.accept} onChange={m.onPick} disabled={m.working || !m.canFill} aria-describedby="upload-types" />
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 15V4" />
            <path d="M7 9l5-5 5 5" />
            <path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
          </svg>
          Add files
        </label>
        <p className="upload__note" id="upload-types">PDF, PNG, JPG, PowerPoint or Word. Up to 10 files, 25 MB each.</p>
        {m.hasFiles && (
          <ul className="file-chips">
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
      </div>
      </section>
      <section className="upload__part" aria-labelledby="start-paste">
        <h2 id="start-paste">2. No materials? Ask Claude</h2>
        <p>
          Give your Claude this prompt. It pulls what it knows about the brand into one summary. Paste what it finds below.{" "}
          <button className="link-btn" type="button" onClick={m.copyPrompt}>Copy a prompt for Claude</button>
        </p>
        <textarea className="paste-box" value={m.text} onChange={m.setText} placeholder="Paste what Claude found, or your own notes" aria-label="Paste what Claude found, or your own notes" />
      </section>
      {!m.canFill && (
        <p className="upload__note" role="note">Filling the brief from materials works on the hosted version of KAI. Here you can continue and fill it in yourself.</p>
      )}
      <p className="upload__status" role="status" aria-live="polite">{m.status}</p>
      {m.error && <p className="upload__error" role="alert">{m.error}</p>}
      <label className="flex items-center gap-8px t-15px">
        <input type="checkbox" checked={skip} onChange={(e) => setSkip(e.target.checked)} />
        I have nothing to add. I'll fill out the form myself.
      </label>
      <div className="upload__actions">
        <button className="btn-cta" type="button" onClick={skip ? vm.toBrief : m.fill} disabled={m.working || !(skip || m.canRun)}>Continue</button>
      </div>
    </div>
  );
}
