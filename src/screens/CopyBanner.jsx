import { mockCopy } from "../app/mockCopy.js";
import { heroStyle } from "./LandingMockup.jsx";
import { mockTheme } from "./mockTheme.js";
import PieceActions from "./PieceActions.jsx";

// Points for each line across the chart, all on one scale so the three sit as layered bands.
const W = 480, H = 170;
function lines(all) {
  const flat = all.flat(), lo = Math.min(...flat), hi = Math.max(...flat), span = hi - lo || 1;
  return all.map((values) => values.map((v, k) => [Math.round((k / (values.length - 1)) * W), Math.round(H - 10 - ((v - lo) / span) * (H - 30))]));
}
const path = (pts) => pts.map(([x, y], k) => (k ? "L" : "M") + x + " " + y).join(" ");

// One ring of the activity gauge: share is 0 to 1 of the circle.
function Ring({ r, share, color }) {
  const length = 2 * Math.PI * r;
  return (
    <>
      <circle cx="60" cy="60" r={r} fill="none" stroke="var(--m-surface)" strokeWidth="8" />
      <circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${length * share} ${length}`} transform="rotate(-90 60 60)" />
    </>
  );
}

// The sample headline and interface line on a promo banner, in the direction's own hero color,
// fonts, corners and button (Figma 476:9785).
export default function CopyBanner({ vm }) {
  const c = vm.cur;
  const copy = mockCopy(vm.f.industry);
  const data = copy.dashboard.chart;
  // The month's own figure, then two quieter ones below it that follow the same trend.
  const series = lines([data, data.map((v) => v * 0.72), data.map((v) => v * 0.48)]);
  const [kpiLabel, kpiValue] = copy.dashboard.kpis[0];

  return (
    <div className="copy-id__card">
      <div className="copy-banner" style={{ ...mockTheme(c), ...heroStyle(c) }}>
        <div className="copy-banner__text">
          <span className="copy-banner__tag">Sample Copy Usage</span>
          <div className="relative">
            {vm.cmode && (
              <button className="pick" type="button" onClick={vm.pins.voiceHead} aria-pressed={vm.pinSel.voiceHead} aria-label="Add the sample headline to the AI edit" />
            )}<PieceActions vm={vm} piece={vm.pieces.voiceHead} />
            <p className="copy-banner__headline">{c.headline}</p>
          </div>
          <div className="relative">
            {vm.cmode && (
              <button className="pick" type="button" onClick={vm.pins.voiceTone} aria-pressed={vm.pinSel.voiceTone} aria-label="Add the interface line to the AI edit" />
            )}<PieceActions vm={vm} piece={vm.pieces.voiceTone} />
            <p className="copy-banner__line">{c.micro}</p>
          </div>
          <div className="copy-banner__form" aria-hidden="true">
            <span className="copy-banner__input">{copy.landing.emailPlaceholder}</span>
            <span className="copy-banner__btn">{copy.landing.subscribe}</span>
          </div>
        </div>
        <div className="copy-banner__visual" aria-hidden="true">
          <div className="copy-banner__chart">
            <span className="copy-banner__chart-title">{copy.dashboard.chartTitle}</span>
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
              {[0.2, 0.4, 0.6, 0.8].map((f) => <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="var(--m-surface)" strokeWidth="1" />)}
              <path d={path(series[0]) + ` L${W} ${H} L0 ${H} Z`} fill="var(--m-primary)" opacity="0.08" />
              <path d={path(series[0])} fill="none" stroke="var(--m-primary)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
              <path d={path(series[1])} fill="none" stroke="var(--m-accent)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
              <path d={path(series[2])} fill="none" stroke="var(--m-ui)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
            </svg>
            <span className="copy-banner__months">{copy.dashboard.months.map((m, k) => <span key={k}>{m}</span>)}</span>
          </div>
          <div className="copy-banner__gauge">
            <svg viewBox="0 0 120 120">
              <Ring r="54" share={0.82} color="var(--m-primary)" />
              <Ring r="42" share={0.64} color="var(--m-ui)" />
              <Ring r="30" share={0.48} color="var(--m-accent)" />
            </svg>
            <span className="copy-banner__kpi">
              <span>{kpiLabel}</span>
              <strong>{kpiValue}</strong>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
