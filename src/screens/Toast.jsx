import { useRef } from "react";
import { usePresence } from "./ProjectChrome.jsx";

// Fades out showing its last message (.toast in flow.css), so it's always rendered.
export default function Toast({ vm }) {
  const shown = usePresence(vm.hasToast, 150);
  const last = useRef(vm);
  if (vm.hasToast) last.current = vm;
  if (!shown) return null;
  const t = last.current;
  return (
    <div className="toast" role="status" {...shown}>
      <span>{t.toast}</span>
      {t.hasUndo && (
        <button className="toast__undo" type="button" onClick={t.doUndo}>Undo</button>
      )}
    </div>
  );
}
