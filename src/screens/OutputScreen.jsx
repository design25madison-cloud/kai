import { useEffect, useRef, useState } from "react";
import CompareView from "./CompareView.jsx";
import ExportMenu from "./ExportMenu.jsx";
import ImagerySection from "./ImagerySection.jsx";
import { AccountMenu, HomeLogo, SaveStatus, useDismiss } from "./ProjectChrome.jsx";
import Moodboard from "./Moodboard.jsx";
import PaletteSection from "./PaletteSection.jsx";
import ProgressRail from "./ProgressRail.jsx";
import TypographySection from "./TypographySection.jsx";
import VisualizationSection from "./VisualizationSection.jsx";
import VoiceSection from "./VoiceSection.jsx";
import WordmarkSection from "./WordmarkSection.jsx";

export default function OutputScreen({ vm }) {
  const [projectMenu, setProjectMenu] = useState(false);
  const [askStart, setAskStart] = useState(false);
  const projectRef = useDismiss(projectMenu, () => { setProjectMenu(false); setAskStart(false); });
  const exportRef = useDismiss(vm.allMenu, vm.toggleAll);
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
  // The rail gives way to the AI chat, which takes over the side of the screen.
  const showRail = vm.isDir && !vm.cmode;
  return (
    <div style={{ paddingRight: vm.panelPad }}>
      {/* The top row stays at the top of the screen. Once the option cards scroll past, it picks
          up a compact copy of them and a divider. */}
      <div className="results-topbar" ref={barRef} data-condensed={condensed || undefined}>
        <div className="results-header__crumb">
          <HomeLogo vm={vm} size="sm" />
          <span className="c-muted t-14px">/</span>
          <div className="relative" ref={projectRef}>
            <button className="crumb-btn" type="button" onClick={() => { setProjectMenu(!projectMenu); setAskStart(false); }} aria-expanded={projectMenu} aria-haspopup="menu">{vm.projectName}</button>
            {projectMenu && (
              <div className={askStart ? "menu menu--start project-menu" : "menu menu--start"}>
                {askStart ? (
                  <div className="project-menu__confirm">
                    <span className="t-13px">Start over? This clears every answer and direction in this project. It can't be undone.</span>
                    <div className="flex gap-8px">
                      <button className="btn btn--danger" type="button" onClick={vm.startOver}>Start over</button>
                      <button className="btn" type="button" onClick={() => { setAskStart(false); setProjectMenu(false); }}>Cancel</button>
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
          <div className="results-topbar__tabs" role="tablist" aria-label="Directions" aria-hidden={!condensed} inert={condensed ? undefined : ""}>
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
            {vm.allMenu && <ExportMenu menu={vm.exportMenu} />}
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
                <button key={t.label} className="results-tab" type="button" role="tab" onClick={t.pick} aria-selected={t.on}>
                  <span className="results-tab__head">
                    <span className="t-14px w-600">{t.label}</span>
                    {t.rec && (
                      <span className="tab-badge">Recommended</span>
                    )}
                  </span>
                  <span className="t-12px">{t.name}</span>
                </button>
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
        <div className="results-body">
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
