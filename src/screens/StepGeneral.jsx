// Layout follows the "General" frame in the KAI Branding Tool Figma file.
function Label({ htmlFor, children, required, suggested, badge }) {
  return (
    <label className="gen-label" htmlFor={htmlFor}>
      {children}
      {required && <span className="gen-label__req" aria-hidden="true">*</span>}
      {suggested && <span className="status-pill">{badge}</span>}
    </label>
  );
}

export default function StepGeneral({ vm }) {
  return (
    <div className="gen" onBlur={vm.trimField}>
      <div className="gen__head">
        <h2 className="onboard-content__title">General Context</h2>
        <p className="gen__sub">Describe all the necessary details about what the incubation is and what it does.</p>
      </div>

      {vm.imported && (
        <div className="p-14px-16px flex col items-flex-start gap-12px bg-bg bd-1px-solid-grey-2 r-12px">
          <span className="t-14px"><strong>{vm.importName}</strong> · {vm.importText}</span>
          <button className="p-8px-14px r-pill bd-1px-solid-grey-1 bg-bg t-13px" type="button" onClick={vm.confirmAll}>{vm.confirmLabel}</button>
        </div>
      )}

      <div className="gen__fields">
        <div className="gen-field">
          <Label htmlFor="f-name" required suggested={vm.sug.name} badge={vm.badgeText}>Incubation name</Label>
          <input className="gen-input" id="f-name" name="name" value={vm.f.name} onChange={vm.onField} placeholder="Enter a name" required />
        </div>

        <div className="gen-field">
          <Label htmlFor="f-legal" required suggested={vm.sug.legal} badge={vm.badgeText}>Legal name</Label>
          <input className="gen-input" id="f-legal" name="legal" value={vm.f.legal} onChange={vm.onField} placeholder="Enter a name" required />
        </div>

        <div className="gen-field gen-field--wide">
          <Label htmlFor="f-desc" required suggested={vm.sug.desc} badge={vm.badgeText}>Company description</Label>
          <textarea className="gen-input gen-textarea" id="f-desc" name="desc" value={vm.f.desc} onChange={vm.onField} placeholder="What the company does, what stage it is in, who is the company for, etc" required />
        </div>

        <div className="gen-field">
          <Label htmlFor="f-industry" required>Industry</Label>
          <select className="gen-input gen-select" id="f-industry" name="industry" value={vm.f.industry} onChange={vm.onField} required>
            <option value="">Select industry</option>
            {vm.industries.map((x) => (
              <option key={x.id} value={x.id}>{x.label}</option>
            ))}
            <option value="other">Other</option>
          </select>
          {vm.f.industry === "other" && (
            <input className="gen-input" id="f-industryOther" name="industryOther" value={vm.f.industryOther} onChange={vm.onField} aria-label="Your industry" placeholder="Your industry" />
          )}
        </div>

        <div className="gen-field">
          <Label htmlFor="f-domain-0">Domains secured</Label>
          {vm.domains.map((d, i) => (
            <div className="gen-domain" key={i}>
              <input
                className="gen-input"
                id={`f-domain-${i}`}
                value={d.value}
                onChange={d.set}
                placeholder="Enter a domain"
                aria-label={i > 0 ? `Domain ${i + 1}` : undefined}
              />
              {d.canRemove && (
                <button className="gen-domain__remove" type="button" onClick={d.remove} aria-label={d.aria}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              )}
            </div>
          ))}
          <button className="gen-link" type="button" onClick={vm.addDomain}>Add another domain</button>
        </div>
      </div>
    </div>
  );
}
