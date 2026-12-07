// Field label used on the brief steps: label text, a red * when required, and the
// "Suggested" pill when the answer was filled in from uploaded materials.
export default function FieldLabel({ htmlFor, id, children, required, suggested, badge }) {
  const Tag = htmlFor ? "label" : "span";
  return (
    <Tag className="gen-label" htmlFor={htmlFor} id={id}>
      {children}
      {required && <span className="gen-label__req" aria-hidden="true">*</span>}
      {suggested && <span className="status-pill">{badge}</span>}
    </Tag>
  );
}
