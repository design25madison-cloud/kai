# KAI prototype

Interactive prototype of the KAI happy path: onboarding → brief → generate → review → alignment meeting → handoff.
Generation is simulated, so no backend or API key is needed.

```bash
npm install
npm run dev
```

## Where things live

- `src/app/BrandApp.jsx`: app state and the logic ported from the original prototype
- `src/app/flow.js`: alignment meeting and handoff
- `src/app/exports.js`: builds `CLAUDE.md`, tokens, and the font guide
- `src/screens/`: one component per screen or section
- `src/styles/tokens.css`: color, type size, and radius tokens
- `src/styles/utilities.css`: single-purpose classes generated from the prototype's inline styles
- `src/styles/flow.css`: meeting, handoff, and print styles

## Hosted version

`npm run dev` is unchanged: it saves projects in the browser and needs no server.

The hosted version (Google Cloud Run) is built from the `Dockerfile`. It differs in two ways:

- **Projects are saved in Postgres,** through `server/app.js`. Each person only sees their own.
- **There's no log in screen.** Google sign-in (IAP) happens before the page loads, and the server reads who is signed in from it.

- **Filling the brief from materials is real.** People upload decks, notes and logos (or paste text), and Gemini fills in the brief from them. Suggested answers are tinted until confirmed. See `server/materials.js`, `server/fill.js` and `src/app/materials.js`. In local mode the screen says it needs the hosted version.
- **Precise editing uses Gemini.** Pick a piece, say what to change, and the server proposes one change to accept or reject. See `server/edit.js` and `src/app/edits.js`. In local mode it falls back to keyword rules.
- **"Suggest answers for the gaps" on the review step is real.** Gemini drafts the unanswered questions from the answers so far, and leaves facts only the team knows (such as domains) empty. In local mode the button inserts sample answers.
- **The PowerPoint export fills in a template.** `src/assets/deck-template.pptx` is an ordinary PowerPoint file: open it in PowerPoint to restyle it. KAI applies a brand's theme colors, fonts, words and photos to it. Its first two slides tell whoever edits it what to keep (theme colors, theme fonts, `{{placeholders}}`, shape names); KAI leaves those two out of every export, along with any other slide holding a shape named `kai-notes`. The top of `src/app/deckTemplate.js` lists exactly what it changes and the shape names it looks for. The template is adapted from [Clean Minimal by SlidesCarnival](https://www.slidescarnival.com/template/clean-minimal/44606), used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): its colors and fonts were moved to the theme, its stock photos replaced with photo frames, and KAI's brand guide slides added. The license requires the small credit link on the closing slide of every exported deck, and a test checks it is still there.
- **The PDF export is that deck as a PDF**, converted by the converter service, which has the brand fonts installed (`converter/fonts.txt`). It works on the hosted version only.
- **Daily limits per person:** 20 fills (materials and gap suggestions together), 200 edits and 50 PDF exports.

`src/app/store.js` picks between the two: `accounts.js` (browser) by default, `accountsRemote.js` (server) when built with `VITE_API=1`.

### Running the hosted version locally

`npm run local` runs the same app the hosted version serves, on your machine, with the real AI, uploads and PDF export.

It is kept apart from the hosted app. Projects save to a Postgres on your machine. Google is called as a separate "local runs" service account with its own uploads bucket (`infra/local.tf`); that account cannot read the hosted bucket, database or secrets, and the server refuses to start as anything else. Two things are shared: Gemini (same project, same bill) and the converter, which keeps nothing. Files uploaded locally are deleted after 30 days. There is no Google sign-in locally: you are always the email in `DEV_USER_EMAIL`.

One-time setup:

1. Start the local Postgres:
   ```bash
   docker run -d --name kai-pg -e POSTGRES_HOST_AUTH_METHOD=trust -p 127.0.0.1:54329:5432 postgres:16
   ```
2. Add your Google account to `local_dev_users` in `infra/terraform.tfvars` and run `terraform apply` in `infra/`.
3. Sign in, so the server can act as the local-runs account: `gcloud auth application-default login`
4. Copy `.env.example` to `.env.local` (git ignores it) and fill it in. `terraform output` prints the service account, bucket and converter values.

Then:

```bash
npm run local      # builds the app, then serves it at http://localhost:8080
npm test           # server tests, against the same Postgres
```

`npm run local` stops with a message if the AI settings are missing. `npm start` runs the server without rebuilding, and without the AI if those settings are left out. Rerun `npm run local` after changing the app's code.
