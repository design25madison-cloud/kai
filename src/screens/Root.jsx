import AuthScreen from "./AuthScreen.jsx";
import BriefScreen from "./BriefScreen.jsx";
import HandoffScreen from "./HandoffScreen.jsx";
import LoadingLayer from "./LoadingLayer.jsx";
import MeetingScreen from "./MeetingScreen.jsx";
import OutputScreen from "./OutputScreen.jsx";
import PreciseEditingPanel from "./PreciseEditingPanel.jsx";
import { usePresence, useResizableWidth } from "./ProjectChrome.jsx";
import ProjectsScreen from "./ProjectsScreen.jsx";
import SplashScreen from "./SplashScreen.jsx";
import StartScreen from "./StartScreen.jsx";
import Toast from "./Toast.jsx";

// The two waits the loading screen covers. tau sets how fast the percentage approaches 90% (loading.js):
// Generate's own steps carry it most of the way, a brief fill is one longer AI request.
function currentWait(vm) {
  if (vm.isGen) return { kind: "gen", label: vm.genLabel, doneLabel: "Your directions are ready", floor: vm.genFloor, tau: 12000 };
  if (vm.isStart && vm.mat.reading) return { kind: "fill", label: "Reading your materials", doneLabel: "Your brief is filled in", hint: "This can take a minute.", tau: 15000 };
  return null;
}

export default function Root({ vm }) {
  const wait = currentWait(vm);
  // The splash fades away over the screen that follows it.
  const splash = usePresence(vm.isSplash, 250);
  // The AI edits panel's width, shared by the panel and the results beside it (--ai-panel-w). 380px
  // is the designers' width; it can be dragged from 320px up to 640px, less where that would leave the page under 900px.
  // roomFor is the width the section rail needs on its own (results.css hides it under 1100px).
  const panel = useResizableWidth({ storageKey: "kai.aiPanelWidth", cssVar: "--ai-panel-w", defaultWidth: 380, minWidth: 320, roomFor: 1100 });
  // Each screen arrives with a fade and a small rise (.page in flow.css). The start page and the
  // brief count as one screen: Next and Back there snap, and the sidebar carries the motion.
  const page = vm.isAuth ? "auth" : vm.isProjects ? "projects" : vm.isStart || vm.isBrief ? "brief" : vm.isOut ? "out" : vm.isMeet ? "meet" : vm.isHandoff ? "handoff" : null;
  return (
    <div className="font-ui c-ink bg-bg minh-screen">
      {/* A finished wait lands on the results or the brief; an error leaves you where you started. */}
      <LoadingLayer wait={wait} succeeded={vm.isOut || vm.isBrief} />
      <div className="screen" inert={wait ? "" : undefined}>
        {splash && <SplashScreen vm={vm} presence={splash} />}
        {page && (
          <div className="page" key={page} data-screen={page}>
            {vm.isAuth && <AuthScreen vm={vm} />}
            {vm.isProjects && <ProjectsScreen vm={vm} />}
            {vm.isStart && <StartScreen vm={vm} />}
            {vm.isBrief && <BriefScreen vm={vm} />}
            {vm.isOut && <OutputScreen vm={vm} railFits={panel.roomy} />}
            {vm.isMeet && <MeetingScreen vm={vm} />}
            {vm.isHandoff && <HandoffScreen vm={vm} />}
          </div>
        )}
        {vm.isOut && <PreciseEditingPanel vm={vm} resize={panel.handleProps} />}
        <Toast vm={vm} />
      </div>
    </div>
  );
}
