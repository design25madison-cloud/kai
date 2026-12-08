# KAI: UI rules

Most changes here are made with AI agents, so the UI stays consistent only through these rules. `src/app/motion.test.js` enforces the checkable ones; the rest are on you. Check every visible change in the running app (`npm run dev`) before calling it done.

These rules are the team's current agreement, not fixed law. To change one, edit this file and its test in the same change, so the reason gets reviewed; don't work around a rule in feature code.

## Motion

**What moves:** what the user's own click opens or changes in place. Navigation, loading and anything the server changes snap.

- Moves: something opening (a menu, a popup, a help modal), a control answering the hand on it (a slider settling on its stop), and a short highlight on what the user just acted on.
- Snaps: moving between screens and brief steps, loading turning into content, and answers the app fills in. Keep the layout steady instead: reserve the space.
- Hover and focus change color only.
- Every transition and animation names a shared curve from `src/styles/tokens.css`. `--ease-out` is the default. `--ease-drawer`, the gentler one, is for side panels and anything large. `--ease-in-out` is for something that moves from one resting place to another on screen.
- Keep motion under 300ms. Leaving is the response, so an exit is quicker than its entrance.
- **Why a custom curve:** a response feels instant when its motion is front-loaded. `--ease-out` covers 40% of the distance in the first 10% of the time; CSS's `ease-out` covers 16% and `ease` 9%, so they read as lag at the moment of the click. One shared curve also makes things that move together look coordinated.
- **Reduced motion keeps fades and drops movement.** Under `prefers-reduced-motion: reduce`, a slide, a zoom or a moving handle turns off; an opacity fade may stay.
- Motion lives in the stylesheets. Motion written in JavaScript (the slider's settle in `SnapRange.jsx`) follows the same curve shape and time limit, and checks reduced motion itself.
