import AuthScreen from "./AuthScreen.jsx";
import BriefScreen from "./BriefScreen.jsx";
import HandoffScreen from "./HandoffScreen.jsx";
import LoadingLayer from "./LoadingLayer.jsx";
import MeetingScreen from "./MeetingScreen.jsx";
import OutputScreen from "./OutputScreen.jsx";
import PreciseEditingPanel from "./PreciseEditingPanel.jsx";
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
  return (
    <div className="font-ui c-ink bg-bg minh-screen">
      {/* A finished wait lands on the results or the brief; an error leaves you where you started. */}
      <LoadingLayer wait={wait} succeeded={vm.isOut || vm.isBrief} />
      <div className="screen" inert={wait ? "" : undefined}>
        {vm.isSplash && <SplashScreen vm={vm} />}
        {vm.isAuth && <AuthScreen vm={vm} />}
        {vm.isProjects && <ProjectsScreen vm={vm} />}
        {vm.isStart && <StartScreen vm={vm} />}
        {vm.isBrief && <BriefScreen vm={vm} />}
        {vm.isOut && <OutputScreen vm={vm} />}
        {vm.isOut && <PreciseEditingPanel vm={vm} />}
        {vm.isMeet && <MeetingScreen vm={vm} />}
        {vm.isHandoff && <HandoffScreen vm={vm} />}
        {vm.hasToast && <Toast vm={vm} />}
      </div>
    </div>
  );
}
