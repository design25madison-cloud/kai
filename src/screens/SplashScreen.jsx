import { useEffect } from "react";
import KaiLogo from "./KaiLogo.jsx";

const HOLD_MS = 1500;

export default function SplashScreen({ vm, presence }) {
  // It stays mounted for its fade after a click leaves it, so the timer stops then, not at unmount.
  const closing = Boolean(presence && "data-closing" in presence);
  useEffect(() => {
    if (closing) return undefined;
    const timer = setTimeout(vm.leaveSplash, HOLD_MS);
    return () => clearTimeout(timer);
    // Runs once: the timer shouldn't restart when the app re-renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closing]);

  return (
    <button className="splash" type="button" onClick={vm.leaveSplash} aria-label="Continue" {...presence}>
      <KaiLogo size="lg" />
    </button>
  );
}
