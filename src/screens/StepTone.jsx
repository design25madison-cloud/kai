import { useState } from "react";
import Label from "./FieldLabel.jsx";
import LookHelpModal, { HelpButton } from "./LookHelpModal.jsx";
import plusIcon from "../assets/plus-sm.svg";
import xIcon from "../assets/x-close-sm.svg";

// Layout follows the "Voice" frame in the KAI Branding Tool Figma file.
export default function StepTone({ vm }) {
  // Which tone word's help modal is open, if any. Voice entries in LOOK_HELP are keyed "voice:<word>".
  const [helpKey, setHelpKey] = useState(null);
  return (
    <div className="gen" onBlur={vm.trimField}>
      {helpKey && <LookHelpModal word={helpKey} onClose={() => setHelpKey(null)} />}
      <div className="gen__head">
        <h2 className="onboard-content__title">Voice</h2>
        <p className="gen__sub">How the brand should sound and feel. The voice represents written text and copy.</p>
      </div>

      <div className="gen__fields">
        <div className="gen-field gen-field--wide" role="group" aria-labelledby="tone-label">
          <Label id="tone-label" required>What are some tones the brand should convey</Label>
          <div className="chip-list">
            {vm.toneChips.map((c) => (
              <button className="chip" key={c.label} type="button" onClick={c.toggle} aria-pressed={c.on}>{c.label}</button>
            ))}
          </div>
          <div className="chip-add">
            <input className="gen-input" id="f-toneIn" name="toneIn" value={vm.f.toneIn} onChange={vm.onField} onKeyDown={vm.toneKey} aria-label="Add your own tone" placeholder="Add your own" />
            <button className="chip chip--icon" type="button" onClick={vm.addTone} aria-label="Add tone">
              <img src={plusIcon} width="18" height="18" alt="" />
            </button>
          </div>
          {vm.toneHint && <p className="gen-hint">{vm.toneHint}</p>}
        </div>

        <div className="gen-field gen-field--wide" role="group" aria-labelledby="voice-sl-label">
          <Label id="voice-sl-label" required>Qualities of company’s tone</Label>
          <div className="look-sliders look-sliders--roomy">
            {vm.voiceSliders.map((sl) => (
              <div className="look-slider" key={sl.key}>
                <input
                  className="look-slider__range"
                  id={sl.id}
                  type="range"
                  min="0"
                  max="4"
                  step="1"
                  value={sl.val}
                  onChange={sl.set}
                  style={{ "--pct": `${sl.val * 25}%` }}
                  aria-label={`${sl.left} to ${sl.right}`}
                  aria-valuetext={["Strongly " + sl.left, sl.left, "No preference", sl.right, "Strongly " + sl.right][sl.val]}
                />
                <div className="look-slider__ends">
                  {[sl.left, sl.right].map((word) => (
                    <span className="look-slider__end" key={word}>
                      {word}
                      {sl.help && <HelpButton label={word} helpKey={`voice:${word}`} ariaLabel={`What ${/^[aeiou]/i.test(word) ? "an" : "a"} ${word.toLowerCase()} tone sounds like`} onOpen={setHelpKey} />}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="gen-field">
          <Label htmlFor="f-banned" required>What are some words to avoid</Label>
          <div className="chip-add">
            <input className="gen-input" id="f-banned" name="bannedIn" value={vm.f.bannedIn} onChange={vm.onField} onKeyDown={vm.bannedKey} placeholder="Add your own" />
            <button className="chip chip--icon" type="button" onClick={vm.addBanned} aria-label="Add word to avoid">
              <img src={plusIcon} width="18" height="18" alt="" />
            </button>
          </div>
          {vm.bannedChips.length > 0 && (
            <ul className="chip-list" aria-label="Words to avoid">
              {vm.bannedChips.map((w) => (
                <li className="chip chip--removable" key={w.label}>
                  {w.label}
                  <button className="chip__remove" type="button" onClick={w.remove} aria-label={w.aria}>
                    <img src={xIcon} width="12" height="12" alt="" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="gen-field gen-field--wide">
          <Label htmlFor="f-brandFeel">What feeling is the brand trying to convey</Label>
          <textarea className="gen-input gen-textarea gen-textarea--short" id="f-brandFeel" name="brandFeel" value={vm.f.brandFeel} onChange={vm.onField} placeholder="Enter a description" />
        </div>

        <div className="gen-field gen-field--wide">
          <Label htmlFor="f-diffFeel">What should feel different from existing solutions</Label>
          <textarea className="gen-input gen-textarea gen-textarea--short" id="f-diffFeel" name="diffFeel" value={vm.f.diffFeel} onChange={vm.onField} placeholder="Enter a description" />
        </div>
      </div>
    </div>
  );
}
