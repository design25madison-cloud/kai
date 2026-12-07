import { useState } from "react";
import Label from "./FieldLabel.jsx";
import { useDismiss } from "./ProjectChrome.jsx";
import helpCircle from "../assets/help-circle.svg";
import plusIcon from "../assets/plus.svg";
import LookHelpModal from "./LookHelpModal.jsx";

const X = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

// Layout follows the "Branding" frame in the KAI Branding Tool Figma file.
export default function StepBranding({ vm }) {
  // Which look-and-feel word's example modal is open, if any.
  const [helpWord, setHelpWord] = useState(null);
  return (
    <div className="gen" onBlur={vm.trimField}>
      {helpWord && <LookHelpModal word={helpWord} onClose={() => setHelpWord(null)} />}
      <div className="gen__head">
        <h2 className="onboard-content__title">Branding Identity</h2>
        <p className="gen__sub">Build the visual identity of the incubation. This will direct how the imagery, colors, and typeface look.</p>
      </div>

      <div className="gen__fields">
        <div className="gen-field gen-field--wide">
          <Label htmlFor="f-meaning" required suggested={vm.sug.meaning} badge={vm.badgeText}>Company name meaning or origin</Label>
          <textarea className="gen-input gen-textarea" id="f-meaning" name="meaning" value={vm.f.meaning} onChange={vm.onField} placeholder="What the company stands for, how its name was chosen, etc" />
        </div>

        <div className="gen-field gen-field--wide">
          <Label htmlFor="f-taglines" required>Taglines or keywords</Label>
          <textarea className="gen-input gen-textarea" id="f-taglines" value={vm.taglinesText} onChange={vm.setTaglines} placeholder="Words or phrases that represent the company, one per line" />
        </div>

        <div className="gen-field gen-field--wide">
          <Label htmlFor="f-imagery" required suggested={vm.sug.imagery} badge={vm.badgeText}>Describe imagery the brand should represent</Label>
          <textarea className="gen-input gen-textarea" id="f-imagery" name="imagery" value={vm.f.imagery} onChange={vm.onField} placeholder="The photos, illustrations or textures the brand should use" />
        </div>

        <div className="gen-field gen-field--wide" role="group" aria-labelledby="look-label">
          <Label id="look-label" required>Desired look and feel</Label>
          <div className="look-sliders">
            {vm.lookSliders.map((ls) => (
              <div className="look-slider" key={ls.k}>
                <input
                  className="look-slider__range"
                  id={ls.id}
                  type="range"
                  min="0"
                  max="4"
                  step="1"
                  value={ls.val}
                  onChange={ls.set}
                  style={{ "--pct": `${ls.val * 25}%` }}
                  aria-label={`${ls.left} to ${ls.right}`}
                  aria-valuetext={["Strongly " + ls.left, ls.left, "No preference", ls.right, "Strongly " + ls.right][ls.val]}
                />
                <div className="look-slider__ends">
                  <span className="look-slider__end">{ls.left}<Help label={ls.left} onOpen={setHelpWord} /></span>
                  <span className="look-slider__end">{ls.right}<Help label={ls.right} onOpen={setHelpWord} /></span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="gen-field gen-field--wide">
          <Label htmlFor="f-lookNote">Additional details about look and feel</Label>
          <textarea className="gen-input gen-textarea" id="f-lookNote" name="lookNote" value={vm.f.lookNote} onChange={vm.onField} placeholder="Enter a description" />
        </div>

        <ColorTiles vm={vm} mode="keep" title="Colors to use" colors={vm.keepColors} />
        <ColorTiles vm={vm} mode="avoid" title="Colors to avoid" colors={vm.avoidColors} />

        <TreatmentSelect chips={vm.treatChips} />

        <div className="gen-field gen-field--wide">
          <Label htmlFor="f-avoidOther">Additional details about what to avoid</Label>
          <textarea className="gen-input gen-textarea" id="f-avoidOther" name="avoidOther" value={vm.f.avoidOther} onChange={vm.onField} placeholder="Enter a description" />
        </div>

        <PairRows
          title="Brands you admire"
          idBase="f-ba"
          rows={vm.brandsAdmired}
          onAdd={vm.addBrandA}
          addLabel="Add another brand"
          namePlaceholder="Enter brand name or URL"
          whyPlaceholder="Enter a description of why you admire this brand"
        />
        <PairRows
          title="Brands you dislike"
          idBase="f-bd"
          rows={vm.brandsDisliked}
          onAdd={vm.addBrandD}
          addLabel="Add another brand"
          namePlaceholder="Enter brand name or URL"
          whyPlaceholder="Enter a description of why you dislike this brand"
        />
        <PairRows
          title="Who is the main competitor"
          required
          idBase="f-comp"
          rows={vm.compRows}
          onAdd={vm.addCompRow}
          addLabel="Add another competitor"
          namePlaceholder="Enter competitor name or URL"
          whyPlaceholder="Enter a description of how you want to differentiate or what you admire"
        />
      </div>
    </div>
  );
}

// Help icon beside a slider end; opens that word's example modal.
function Help({ label, onOpen }) {
  return (
    <button className="help-tip__btn" type="button" aria-label={`What ${label} looks like`} aria-haspopup="dialog" onClick={() => onOpen(label)}>
      <img src={helpCircle} width="16" height="16" alt="" />
    </button>
  );
}

// Swatch tiles for a color list, with a + tile that opens the shared color picker.
function ColorTiles({ vm, mode, title, colors }) {
  const open = vm.pk.open && vm.pk.mode === mode;
  return (
    <div className="gen-field gen-field--wide" role="group" aria-label={title}>
      <Label>{title}</Label>
      <div className="color-tiles">
        {colors.map((c) => (
          <div className="color-tile" key={c.hex} style={{ background: c.hex }} title={c.hex}>
            <button className="color-tile__remove" type="button" onClick={c.remove} aria-label={c.aria}><X size={10} /></button>
          </div>
        ))}
        <button className="color-tile color-tile--add" type="button" onClick={() => vm.openPicker(mode)} aria-expanded={open} aria-label={mode === "keep" ? "Add a color to use" : "Add a color to avoid"}>
          <img src={plusIcon} width="24" height="24" alt="" />
        </button>
      </div>
      {open && <ColorPicker vm={vm} />}
    </div>
  );
}

// "Graphical treatment to avoid": a select-style button that opens a checklist.
function TreatmentSelect({ chips }) {
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const picked = chips.filter((c) => c.on).map((c) => c.label);
  return (
    <div className="gen-field" ref={ref}>
      <Label htmlFor="f-treat">Graphical treatment to avoid</Label>
      <div className="multi-select">
        <button
          className={`gen-input gen-select multi-select__btn${picked.length ? "" : " is-empty"}`}
          id="f-treat"
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
        >
          {picked.length ? picked.join(", ") : "Select treatments to avoid"}
        </button>
        {open && (
          <ul className="multi-select__menu" role="group" aria-label="Graphical treatments to avoid">
            {chips.map((c) => (
              <li key={c.label}>
                <label className="multi-select__opt">
                  <input type="checkbox" checked={c.on} onChange={c.toggle} />
                  {c.label}
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// A name field with a description below it, repeated, with an "Add another" link.
function PairRows({ title, required, idBase, rows, onAdd, addLabel, namePlaceholder, whyPlaceholder }) {
  return (
    <div className="gen-field gen-field--wide">
      <Label htmlFor={`${idBase}-0`} required={required}>{title}</Label>
      {rows.map((r, i) => (
        <div className="pair-row" key={i}>
          <div className="gen-domain pair-row__name">
            <input className="gen-input" id={`${idBase}-${i}`} value={r.name} onChange={r.setName} placeholder={namePlaceholder} aria-label={i > 0 ? `${title}, ${i + 1}` : undefined} />
            {r.canRemove && (
              <button className="gen-domain__remove" type="button" onClick={r.remove} aria-label={`Remove ${r.name || "this entry"}`}><X /></button>
            )}
          </div>
          <textarea className="gen-input gen-textarea" value={r.why} onChange={r.setWhy} placeholder={whyPlaceholder} aria-label={`Description for ${r.name || title}`} />
        </div>
      ))}
      <button className="gen-link" type="button" onClick={onAdd}>{addLabel}</button>
    </div>
  );
}

// The hue wheel and hex field, shared by Colors to use and Colors to avoid. vm.pk.mode says
// which list the picked color joins.
function ColorPicker({ vm }) {
  return (
    <div className="p-18px r-12px bd-1px-solid-line flex gap-24px wrap items-center">
      <div className="relative w-px-200px h-200px flex-none">
        <button className="w-px-200px h-200px r-50pct bd-0 p-0 bg-radial-gradient-closest-side-hsl-0-0pct-50pct-transparent-conic-gradient-from-0deg-hsl-0-100pct-50pct-hsl-60-100pct-50pct-hsl-120-100pct-50pct-hsl-180-100pct-50pct-hsl-240-100pct-50pct-hsl-300-100pct-50pct-hsl-360-100pct-50pct cursor-crosshair" type="button" onClick={vm.pickWheel} aria-label="Color wheel: click to pick a hue and saturation" />
        <span className="absolute w-px-16px h-16px m-8px-0-0--8px r-50pct bd-2px-solid-bg shadow-0-0-0-1px-ink pointe-none" aria-hidden="true" style={{ left: vm.pk.x, top: vm.pk.y, background: vm.pk.hex }} />
      </div>
      <div className="flex col gap-12px minw-220px flex-1">
        <div className="flex gap-12px items-center">
          <div className="w-px-64px h-64px r-8px bd-1px-solid-line" style={{ background: vm.pk.hex }} />
          <div className="flex col gap-4px">
            <label className="t-12px" htmlFor="pk-hex">Hex</label>
            <input className="w-px-120px p-8px r-pill bd-1px-solid-grey-2 ff-monospace t-14px" id="pk-hex" value={vm.pk.hexText} onChange={vm.setPickHex} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); vm.addPicked(); } }} placeholder=" " aria-invalid={vm.pk.badHex} aria-describedby={vm.pk.badHex ? "pk-hex-err" : undefined} />
            {vm.pk.badHex && <span className="t-12px c-ink-2" id="pk-hex-err" role="alert">Not a color code. Use # and six characters, like #1A2B3C.</span>}
          </div>
        </div>
        <div className="flex col gap-4px">
          <label className="t-12px" htmlFor="pk-l">Lightness: {vm.pk.l}%</label>
          <input className="accent-ink" id="pk-l" type="range" min="5" max="95" value={vm.pk.l} onChange={vm.setPickL} />
        </div>
        <div className="flex gap-8px">
          <button className="p-10px-16px r-pill bd-0 bg-action c-bg t-14px w-600" type="button" onClick={vm.addPicked} disabled={vm.pk.badHex}>{vm.pk.mode === "keep" ? "Add to colors to use" : "Add to colors to avoid"}</button>
          <button className="p-10px-16px r-pill bd-1px-solid-grey-1 bg-bg t-14px" type="button" onClick={vm.closePicker}>Cancel</button>
        </div>
      </div>
    </div>
  );
}
