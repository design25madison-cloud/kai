import { useEffect, useRef, useState } from "react";
import CompareView from "./CompareView.jsx";
import ExportMenu from "./ExportMenu.jsx";
import ImagerySection from "./ImagerySection.jsx";
import { AccountMenu, HomeLogo, SaveStatus, useDismiss } from "./ProjectChrome.jsx";
import Moodboard from "./Moodboard.jsx";
import PaletteSection from "./PaletteSection.jsx";
import ProgressRail from "./ProgressRail.jsx";
import TypographySection from "./TypographySection.jsx";
import UiPrimarySection from "./UiPrimarySection.jsx";
import VisualizationSection from "./VisualizationSection.jsx";
import VoiceSection from "./VoiceSection.jsx";
import WordmarkSection from "./WordmarkSection.jsx";

export default function OutputScreen({ vm }) {
  const [projectMenu, setProjectMenu] = useState(false);
  const [askStart, setAskStart] = useState(false);
  const projectRef = useDismiss(projectMenu, () => { setProjectMenu(false); setAskStart(false); });
  const exportRef = useDismiss(vm.allMenu, vm.toggleAll);
  // Once the option cards scroll up out of view, a condensed bar takes over at the top.
  const tabsRef = useRef(null);
  const [condensed, setCondensed] = useState(false);
  useEffect(() => {
    const tabs = tabsRef.current;
    if (!tabs) {
      setCondensed(false);
      return undefined;
    }
    const watch = new IntersectionObserver(([entry]) => {
      setCondensed(!entry.isIntersecting && entry.boundingClientRect.bottom <= 0);
    });
    watch.observe(tabs);
    return () => watch.disconnect();
  }, [vm.isDir]);
  // The rail gives way to the AI chat, which takes over the side of the screen.
  const showRail = vm.isDir && !vm.cmode;
  return (
    <div style={{ paddingRight: vm.panelPad }}>
      <header className="results-header">
        <div className="results-header__inner">
          <div className="results-header__row">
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
            <div className="results-header__actions">
              <div className="relative" ref={condensed ? undefined : exportRef}>
                <button className="icon-btn" type="button" onClick={vm.toggleAll} aria-expanded={vm.allMenu} aria-label="Export page"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V4" /><path d="M7 9l5-5 5 5" /><path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" /></svg></button>
                {vm.allMenu && !condensed && <ExportMenu menu={vm.exportMenu} />}
              </div>
              <AccountMenu vm={vm} />
            </div>
          </div>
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
                  <span className="flex gap-8px items-center">
                    <span className="t-14px w-600">{t.label}</span>
                    {t.rec && (
                      <span className="tab-badge t-11px p-1px-8px r-9px bg-ink c-bg">Recommended</span>
                    )}
                  </span>
                  <span className="t-12px">{t.name}</span>
                </button>
              ))}
            </div>
          </div>
          )}
      </header>
      {vm.isDir && (
        <div className="sticky-nav" data-shown={condensed || undefined} aria-hidden={!condensed} inert={condensed ? undefined : ""} style={{ right: vm.panelPad }}>
          <div className="sticky-nav__crumb">
            <HomeLogo vm={vm} size="sm" />
            <span className="t-14px">/</span>
            <span className="sticky-nav__project">{vm.projectName}</span>
            <SaveStatus vm={vm} />
          </div>
          <div className="sticky-nav__tabs" role="tablist" aria-label="Directions">
            {vm.optTabs.map((t) => (
              <button key={t.label} className="sticky-nav__tab" type="button" role="tab" onClick={t.pick} aria-selected={t.on} title={t.name}>{t.label}</button>
            ))}
          </div>
          <div className="sticky-nav__actions relative" ref={condensed ? exportRef : undefined}>
            <button className="mb-action-btn" type="button" onClick={vm.toggleAll} aria-expanded={condensed && vm.allMenu}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V4" /><path d="M7 9l5-5 5 5" /><path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" /></svg>
              Export
            </button>
            {vm.allMenu && condensed && <ExportMenu menu={vm.exportMenu} />}
          </div>
        </div>
      )}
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
          <PaletteSection vm={vm} />
          <UiPrimarySection vm={vm} />
          <TypographySection vm={vm} />
          <ImagerySection vm={vm} />
          <VisualizationSection vm={vm} />
          <VoiceSection vm={vm} />
        </div>
        </div>
      )}
      {vm.isCmp && <CompareView vm={vm} />}
    </div>
  );
}
