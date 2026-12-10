import { useEffect, useRef, useState } from "react";
import CompareView from "./CompareView.jsx";
import ExportMenu from "./ExportMenu.jsx";
import ImagerySection from "./ImagerySection.jsx";
import { AccountMenu, HomeLogo, SaveStatus, useDismiss, usePresence } from "./ProjectChrome.jsx";
import Moodboard from "./Moodboard.jsx";
import PaletteSection from "./PaletteSection.jsx";
import ProgressRail from "./ProgressRail.jsx";
import TypographySection from "./TypographySection.jsx";
import VisualizationSection from "./VisualizationSection.jsx";
import VoiceSection from "./VoiceSection.jsx";
import WordmarkSection from "./WordmarkSection.jsx";

const tabText = (t) => (
  <>
    <span className="results-tab__head">
      <span className="t-14px w-600">{t.label}</span>
      {t.rec && (
        <span className="tab-badge">Recommended</span>
      )}
    </span>
    <span className="t-12px">{t.name}</span>
  </>
);

export default function OutputScreen({ vm, panelRoom = 0 }) {
  const [projectMenu, setProjectMenu] = useState(false);
  const [askStart, setAskStart] = useState(false);
  // Closing leaves askStart as it was, so the menu fades out as it looked; opening resets it.
  const projectRef = useDismiss(projectMenu, () => setProjectMenu(false));
  const exportRef = useDismiss(vm.allMenu, vm.toggleAll);
  const projectPop = usePresence(projectMenu, 100);
  const exportPop = usePresence(vm.allMenu, 100);
  // Once the option cards scroll up out of view, the sticky top row condenses.
  const tabsRef = useRef(null);
  const barRef = useRef(null);
  const [condensed, setCondensed] = useState(false);
  useEffect(() => {
    const tabs = tabsRef.current;
    if (!tabs) {
      setCondensed(false);
      return undefined;
    }
    // "Out of view" means under the sticky row, not past the top of the window: the row covers the
    // cards before they leave the screen.
    const bar = barRef.current ? barRef.current.offsetHeight : 0;
    const watch = new IntersectionObserver(([entry]) => {
      setCondensed(!entry.isIntersecting && entry.boundingClientRect.bottom <= bar);
    }, { rootMargin: `-${bar}px 0px 0px 0px` });
    watch.observe(tabs);
    return () => watch.disconnect();
  }, [vm.isDir]);
  // The pieces rise in once, when the results first arrive (.results-body[data-arriving]). Switching
  // options snaps, like Regenerate, so one option can be compared with the next; so does coming
  // back from Compare.
  const option = vm.optTabs.findIndex((t) => t.on);
  // Dark preview crossfades the moodboard and deck colors (.results-body[data-dark-fade]). Only the
  // toggle does: the same colors changing on Regenerate or an option switch snap.
  const darkSeen = useRef(vm.darkPrev);
  const [darkFade, setDarkFade] = useState(false);
  if (darkSeen.current !== vm.darkPrev) {
    darkSeen.current = vm.darkPrev;
    setDarkFade(true);
  }
  useEffect(() => {
    if (!darkFade) return;
    const timer = setTimeout(() => setDarkFade(false), 250);
    return () => clearTimeout(timer);
  }, [darkFade, vm.darkPrev]);
  // Regenerate: the button of each section regenerated since this view opened turns its arrow once
  // (--fresh in results.css), and so does the moodboard's. Two names for the one turn, because an animation only replays when its name changes.
  const freshSeen = useRef(vm.fresh);
  if (!vm.isDir) freshSeen.current = vm.fresh;
  const freshVars = {};
  let freshAll = 0;
  for (const id of ["word", "palette", "type", "refs", "voice"]) {
    const n = vm.fresh[id] || 0;
    if (n === (freshSeen.current[id] || 0)) continue;
    freshVars["--fresh-" + id] = n % 2 ? "fresh-a" : "fresh-b";
    freshAll += n;
  }
  // The moodboard's name flips once each time the sum moves: flipping on the sum's own parity
  // would miss two sections changing together.
  const moodTurn = useRef({ sum: 0, n: 0 });
  if (moodTurn.current.sum !== freshAll) moodTurn.current = { sum: freshAll, n: moodTurn.current.n + 1 };
  if (freshAll) freshVars["--fresh-mood"] = moodTurn.current.n % 2 ? "fresh-a" : "fresh-b";
  // Marked only while the arrival plays (the last piece starts at 140ms and takes 200ms). Left on,
  // its rule would outrank the Show link's highlight and replay on anything that mounts later.
  const [arriving, setArriving] = useState(vm.isDir);
  useEffect(() => {
    const timer = setTimeout(() => setArriving(false), 400);
    return () => clearTimeout(timer);
  }, []);
  // Beside the open AI edits panel the rail stays only while the results still have the width the
  // rail needs on its own (results.css hides it under 1100px); in less, it gives way to the panel.
  const showRail = vm.isDir && (!vm.cmode || panelRoom >= 1100);
  return (
    <div style={{ paddingRight: vm.panelPad }}>
      {/* The top row stays at the top of the screen. Once the option cards scroll past, it picks
          up a compact copy of them and a divider. */}
      <div className="results-topbar" ref={barRef} data-condensed={condensed || undefined}>
        <div className="results-header__crumb">
          <HomeLogo vm={vm} size="sm" />
          <span className="c-muted t-14px">/</span>
          <div className="relative" ref={projectRef}>
            <button className="crumb-btn" type="button" onClick={() => { if (!projectMenu) setAskStart(false); setProjectMenu(!projectMenu); }} aria-expanded={projectMenu} aria-haspopup="menu">{vm.projectName}</button>
            {projectPop && (
              <div className={askStart ? "menu menu--start project-menu" : "menu menu--start"} {...projectPop}>
                {askStart ? (
                  <div className="project-menu__confirm">
                    <span className="t-13px">Start over? This clears every answer and direction in this project. It can't be undone.</span>
                    <div className="flex gap-8px">
                      <button className="btn btn--danger" type="button" onClick={vm.startOver}>Start over</button>
                      <button className="btn" type="button" onClick={() => setProjectMenu(false)}>Cancel</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <button className="menu__item" type="button" onClick={vm.backToBrief}>Edit answers</button>
                    <button className="menu__item" type="button" onClick={() => setAskStart(true)}>Start over</button>
                  </>
                )}
              </div>
            )}
          </div>
          <SaveStatus vm={vm} />
        </div>
        {vm.isDir && (
          <div className="results-topbar__tabs" role="tablist" aria-label="Directions" aria-hidden={!condensed} inert={condensed ? undefined : ""} style={{ "--n": vm.optTabs.length, "--i": option }}>
            <span className="results-topbar__pill" aria-hidden="true" />
            {vm.optTabs.map((t) => (
              <button key={t.label} className="results-topbar__tab" type="button" role="tab" onClick={t.pick} aria-selected={t.on} title={t.name}>{t.label}</button>
            ))}
          </div>
        )}
        <div className="results-header__actions">
          <div className="relative" ref={exportRef}>
            <button className="mb-action-btn" type="button" onClick={vm.toggleAll} aria-expanded={vm.allMenu}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V4" /><path d="M7 9l5-5 5 5" /><path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" /></svg>
              Export
            </button>
            {exportPop && <ExportMenu menu={vm.exportMenu} presence={exportPop} />}
          </div>
          <div className="results-topbar__account">
            <AccountMenu vm={vm} />
          </div>
        </div>
      </div>
      <header className="results-header">
        <div className="results-header__inner">
          <div className="results-header__row">
            <div className="view-toggle" role="group" aria-label="View">
              <button className="view-toggle__btn" type="button" onClick={vm.viewDir} aria-pressed={vm.isDir} style={{ background: vm.vDirBg, color: vm.vDirFg }}>Direct</button>
              <button className="view-toggle__btn" type="button" onClick={vm.viewCmp} aria-pressed={vm.isCmp} style={{ background: vm.vCmpBg, color: vm.vCmpFg }}>Compare</button>
            </div>
          </div>
        </div>
          {vm.isDir && (
          <div className={showRail ? "results-body-wrap--rail" : undefined}>
            <div className="results-tabs" role="tablist" aria-label="Directions" ref={tabsRef}>
              {vm.optTabs.map((t) => (
                <button key={t.label} className="results-tab" type="button" role="tab" onClick={t.pick} aria-selected={t.on}>{tabText(t)}</button>
              ))}
            </div>
          </div>
          )}
      </header>
      {vm.roundNotice && (
        <div className="round-notice" role="status">
          <div className="round-notice__inner">
            <div className="round-notice__text">
              <span className="t-14px w-600">{vm.roundNotice.title}</span>
              <span className="t-13px c-ink-2">{vm.roundNotice.locked} {vm.roundNotice.open}</span>
            </div>
            <button className="link-btn" type="button" onClick={vm.dismissNotice}>Dismiss</button>
          </div>
        </div>
      )}
      {showRail && <ProgressRail />}
      {vm.isDir && (
        <div className={showRail ? "results-body-wrap--rail" : undefined}>
        <div className="results-body" data-arriving={arriving ? "" : undefined} data-dark-fade={darkFade ? "" : undefined} style={freshVars}>
          <Moodboard vm={vm} />
          <WordmarkSection vm={vm} />
          <VisualizationSection vm={vm} />
          <VoiceSection vm={vm} />
          <PaletteSection vm={vm} />
          <TypographySection vm={vm} />
          <ImagerySection vm={vm} />
        </div>
        </div>
      )}
      {vm.isCmp && <CompareView vm={vm} />}
    </div>
  );
}
