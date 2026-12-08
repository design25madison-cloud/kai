// The loading screen's percentage. Nothing it waits on reports real progress (one AI request, or
// Generate's fixed steps plus one), so the number only claims what's true: it climbs toward 90%
// while the work runs, never past it, and reaches 100% only when the work has actually finished.
export const LOADING_CAP = 90;

// elapsed: ms since the wait began. tau: how quickly it approaches the cap (about 63% of the way
// after tau ms). floor: a stage the work has really reached, such as Generate's current step.
export function loadingPercent({ elapsed, tau, floor = 0, done = false }) {
  if (done) return 100;
  const creep = LOADING_CAP * (1 - Math.exp(-Math.max(0, elapsed) / tau));
  return Math.floor(Math.min(LOADING_CAP, Math.max(floor, creep)));
}

// Generate's steps as the floor the number can't drop below, in step order.
export const GEN_FLOORS = [0, 16, 35, 55, 73];
