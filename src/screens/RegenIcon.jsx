// The arrow on every Regenerate button. It turns once when that button's result arrives
// (.regen-icon in results.css), which is the only sign of it: the result itself snaps in.
export default function RegenIcon({ size = 20, strokeWidth = 1.8 }) {
  return (
    <svg className="regen-icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 11a8 8 0 1 0-2.3 5.7" />
      <path d="M20 4v7h-7" />
    </svg>
  );
}
