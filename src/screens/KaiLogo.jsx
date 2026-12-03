import markLarge from "../assets/kai-mark-large.svg";
import mark from "../assets/kai-mark.svg";

const MARKS = {
  lg: { src: markLarge, width: 84.8, height: 52 },
  md: { src: mark, width: 42.5, height: 26 },
  sm: { src: mark, width: 29.3, height: 18 },
};

export default function KaiLogo({ size = "md", className = "" }) {
  const m = MARKS[size];
  return (
    <span className={`kai-logo kai-logo--${size} ${className}`} role="img" aria-label="KAI">
      <span aria-hidden="true">KAI</span>
      <img src={m.src} width={m.width} height={m.height} alt="" />
    </span>
  );
}
