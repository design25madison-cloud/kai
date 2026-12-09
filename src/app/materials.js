// The "I have some materials to start" screen: uploads, pasted notes, and filling the brief from
// them. The reading happens on the hosted server (server/materials.js), so in local mode
// (`npm run dev`, no server) the screen explains that instead.
import accounts from "./store.js";
import { applyFill, suggestedKeys } from "./fill.js";

const MAX_FILES = 10;
const MAX_BYTES = 25 * 1024 * 1024;
export const ACCEPT = ".pdf,.png,.jpg,.jpeg,.pptx,.docx";

// What the "Copy a prompt for Claude" link copies. The designers wrote it: Claude interviews the
// person, then writes one brief to paste back here. The fill step reads the result as free text.
export const CLAUDE_PROMPT = `I'm about to use KAI, a tool that builds a brand moodboard from a brief. Help me fill in its fields.
How to work:

1. First, use anything already in this chat, my project files, documents, or meeting transcripts I've shared. Don't ask me for things you can already find.
2. Then ask me about whatever's missing, 2–3 questions at a time, in plain language. If I'm unsure, give me a few options to pick from.
3. Every field marked REQUIRED must be answered before you write the brief. Rough answers are fine, but never fill one in with a guess.
4. Ask about the optional fields once, as a group, after the required ones are done. If I skip one or you can't find it, write "Not provided." Never make them up.
5. Keep each answer short enough to paste into a form field (1–3 sentences or a short list).
6. For each slider, give a number from 1 to 5: 1 = fully the left word, 3 = balanced, 5 = fully the right word. Add a few words on why.
7. If I'm unsure about a slider, explain both ends using the vocabulary below. For voice sliders, show me the example lines from both ends and ask which sounds more like us.
8. When everything is answered, output the brief exactly as formatted at the end.

Slider vocabulary
Look and feel

* Warm: colors, type and imagery that feel human, inviting and approachable, like earthy reds, ambers and creams, and natural textures, instead of cool, clinical or techy.
* Cool: colors, type and imagery that feel calm, precise and modern, like blues, slate greys and crisp whites, clean geometric sans fonts, and sleek, minimal visuals, instead of warm, earthy or handmade.
* Serif: fonts with small strokes (serifs) at the ends of letters, which feel classic, trustworthy and editorial, like Times or Garamond.
* Sans serif: fonts without those strokes, which feel clean, modern and direct, like Helvetica or Inter.
* Minimalist: a pared-back look with lots of white space, few colors and simple type, so every element earns its place. Often sleek, with few visual assets and a focus on hierarchy.
* Maximalist: a bold, layered look with rich color, mixed type and lots of visual assets, so the brand feels full of personality. Often expressive, with pattern, texture and dense imagery, focused on energy over restraint.
* Soft: rounded shapes, gentle curves and smooth edges that feel friendly, calm and approachable, often with muted colors, organic forms and rounded type.
* Geometric: clean, precise shapes built from circles, squares and straight lines that feel structured, modern and confident, often with crisp edges, grids and geometric type.

Tone of voice (with example lines)

* Warm: friendly, personal and conversational, like a person who's glad you're here.
"Hey there, welcome in!" / "We saved you a seat." / "Questions? We're always happy to chat." / "Your order's on its way. You're going to love it!"
* Professional: clear, polished and confident, credible and focused on results.
"Welcome to your dashboard." / "Your account has been created successfully." / "Contact our team for further assistance." / "Your order has shipped and will arrive within 3–5 days."
* Calm: steady, gentle and reassuring, like a deep breath.
"Take your time. We'll be here." / "Everything's taken care of." / "Settle in and explore at your own pace." / "Your order is on its way."
* Energetic: upbeat, bold and fast-moving, exciting and full of momentum.
"Let's go! Your adventure starts now." / "Big news: it's finally here!" / "Don't wait, jump right in!" / "Your order's on the move!"
* Playful: witty, lighthearted and a little cheeky, fun to be around.
"Well, hello there." / "Oops! That page wandered off." / "Snack break? We won't tell." / "Your order's packed and doing a happy dance."
* Serious: direct, measured and grounded, trustworthy and weighty.
"Your security is our priority." / "This page could not be found." / "Review the details below before continuing." / "Your order has been confirmed."
* Comprehensive: detailed, thorough and informative, expert and leaving nothing out.
"Here's everything you need to know before you get started, from setup to billing." / "This plan includes 24/7 support, unlimited storage and advanced analytics." / "Shipping takes 3–5 business days, and you'll get tracking updates by email." / "Read our full guide for step-by-step instructions and tips."
* Simple: short, clear and easy to scan, effortless.
"Get started in one click." / "Everything you need. Nothing you don't." / "Ships in 3–5 days." / "Sign up. Start creating."

KAI Brief
1. General Context
Incubation name (REQUIRED)
Legal name (REQUIRED)
Company description (REQUIRED): what the company does, what stage it's in, and who it's for
Industry (REQUIRED): one industry
Domains secured (optional): one or more domains
2. Branding Identity
Company name meaning or origin (REQUIRED): what the company stands for and how the name was chosen
Taglines or keywords (REQUIRED): words or phrases that represent the company
Imagery the brand should represent (REQUIRED)
Desired look and feel (REQUIRED)

* Warm (1) to Cool (5):
* Serif (1) to Sans serif (5):
* Minimalist (1) to Maximalist (5):
* Soft (1) to Geometric (5):
Additional details about look and feel (optional)
Colors to use (optional): hex codes or color names
Colors to avoid (optional): hex codes or color names
Graphical treatments to avoid (optional): e.g. gradients, illustration, heavy texture
Additional details about what to avoid (optional)
Brands you admire (optional): name or URL, and why, for each
Brands you dislike (optional): name or URL, and why, for each
Main competitor (REQUIRED): name or URL, plus how you want to be different or what you admire about them. Add more competitors if there are any.
Additional images to include (optional): list any images or links to upload to KAI separately

3. Audience
Repeat this block for each user type.
User 1

* Who is the user (REQUIRED):
* Describe the user (REQUIRED):
* What problem is the incubation solving for this user (REQUIRED):
* Why do existing solutions fall short for this user (REQUIRED):

4. Voice
Tones the brand should convey (REQUIRED): choose from Sturdy, Industrial, Precise, Playful, Minimal, Warm, Calm, Bold, and add your own
Qualities of the company's tone (REQUIRED)

* Warm (1) to Professional (5):
* Calm (1) to Energetic (5):
* Playful (1) to Serious (5):
* Comprehensive (1) to Simple (5):
Words to avoid (REQUIRED): a list of words
What feeling the brand is trying to convey (optional)
What should feel different from existing solutions (optional)`;

// Called when the screen opens, so files added earlier show up again.
export function loadMaterials(app) {
  if (!accounts.canFill || !app.state.projectId) return;
  accounts
    .listFiles(app.state.projectId)
    .then((files) => app.setState({ files }))
    .catch((err) => app.setState({ fillError: err.message }));
}

async function addFiles(app, picked) {
  const projectId = app.state.projectId;
  let files = app.state.files || [];
  const problems = [];
  for (const file of Array.from(picked)) {
    if (app.state.projectId !== projectId) return; // They opened another project; stop adding to this one.
    if (files.length >= MAX_FILES) {
      problems.push(`A project can hold ${MAX_FILES} files.`);
      break;
    }
    if (file.size > MAX_BYTES) {
      problems.push(`${file.name} is over 25 MB.`);
      continue;
    }
    app.setState({ uploading: file.name });
    try {
      files = files.concat(await accounts.uploadFile(projectId, file));
      if (app.state.projectId === projectId) app.setState({ files });
    } catch (err) {
      problems.push(err.message);
    }
  }
  if (app.state.projectId === projectId) app.setState({ uploading: "", fillError: problems.join(" ") });
}

// An answer that arrives after the person opened another project must not land in that one.
const stillOn = (app, projectId) => app.state.projectId === projectId;

function fill(app) {
  const projectId = app.state.projectId;
  app.setState({ fillBusy: true, fillError: "" });
  accounts
    .fillBrief(projectId, app.state.material || "")
    .then(({ fill: answers, count }) => {
      if (!stillOn(app, projectId)) return;
      if (!count) {
        app.setState({ fillBusy: false, fillError: "We couldn't find any brief answers in that material. Add more, or fill in the brief yourself." });
        return;
      }
      const { patch, filled } = applyFill(app.state, answers);
      app.setState({ ...patch, fillBusy: false, screen: "brief", step: 1 });
      app.showToast(filled ? `${filled} answers suggested from your materials.` : "Nothing new to add. Your own answers were kept.");
    })
    .catch((err) => stillOn(app, projectId) && app.setState({ fillBusy: false, fillError: err.message }));
}

// "Suggest answers for the gaps" on the review step: the server drafts the unanswered questions
// from the answers given so far, plus any files and notes the project has.
function fillGaps(app) {
  const s = app.state;
  if (s.fillBusy) return;
  // The server keeps only the fields the brief asks (sanitizeFill), so older keys in s.f are dropped there.
  const brief = { ...s.f, tone: s.tone, banned: s.banned, avoidT: s.avoidT, keepC: s.keepC, avoidC: s.avoidC, comps: s.comps, brandsA: s.brandsA, brandsD: s.brandsD, users: s.users, domains: s.domains, taglines: s.taglines };
  app.setState({ fillBusy: true, fillError: "" });
  accounts
    .fillBrief(s.projectId, s.material || "", brief)
    .then(({ fill: answers }) => {
      if (!stillOn(app, s.projectId)) return;
      const { patch, filled } = applyFill(app.state, answers);
      app.setState({ ...patch, fillBusy: false });
      app.showToast(filled ? `${filled} answers suggested. They're tinted in the brief, so check each one.` : "Nothing to suggest. The open questions need facts only you know.");
    })
    .catch((err) => stillOn(app, s.projectId) && app.setState({ fillBusy: false, fillError: err.message }));
}

export function materialVals(app) {
  const s = app.state;
  const files = s.files || [];
  const working = !!s.uploading || !!s.fillBusy;
  const suggested = suggestedKeys(s);
  const textKeys = suggested.filter((k) => k.startsWith("f.")).map((k) => k.slice(2));

  return {
    mat: {
      canFill: accounts.canFill,
      accept: ACCEPT,
      files: files.map((file) => ({
        id: file.id,
        name: file.name,
        removeAria: `Remove ${file.name}`,
        remove: () =>
          accounts
            .deleteFile(s.projectId, file.id)
            .then(() => app.setState({ files: (app.state.files || []).filter((x) => x.id !== file.id) }))
            .catch((err) => app.setState({ fillError: err.message })),
      })),
      hasFiles: files.length > 0,
      working,
      // Filling the brief from uploads and notes: the loading screen covers the start screen meanwhile.
      reading: !!s.fillBusy,
      status: s.uploading ? `Adding ${s.uploading}…` : s.fillBusy ? "Reading your materials. This can take a minute." : "",
      error: s.fillError || "",
      text: s.material || "",
      setText: (e) => app.setState({ material: e.target.value.slice(0, 100000) }),
      onPick: (e) => {
        addFiles(app, e.target.files);
        e.target.value = ""; // So picking the same file again still fires.
      },
      onDrop: (e) => {
        e.preventDefault();
        if (!working) addFiles(app, e.dataTransfer.files);
      },
      onDragOver: (e) => e.preventDefault(),
      copyPrompt: () =>
        navigator.clipboard.writeText(CLAUDE_PROMPT).then(
          () => app.showToast("Prompt copied. Paste it into Claude."),
          () => app.showToast("Couldn't copy the prompt in this browser."),
        ),
      canRun: accounts.canFill && !working && (files.length > 0 || !!(s.material || "").trim()),
      fill: () => fill(app),
    },

    // The brief's review pattern: a banner with "Confirm all", a pill on the main labels, and a
    // tint on every suggested text field (BriefScreen turns sugCss into a style rule).
    sug: Object.fromEntries(textKeys.map((k) => [k, true])),
    sugCss: textKeys.length ? `${textKeys.map((k) => `[name="${k}"]`).join(",")}{background:var(--color-tint)}` : "",
    badgeText: "Suggested",
    imported: suggested.length > 0,
    importName: "Suggested answers",
    importText: `${suggested.length} ${suggested.length === 1 ? "answer" : "answers"} suggested. Suggested fields are tinted, so check each one.`,
    confirmLabel: "Confirm all",
    confirmAll: () => app.setState({ sugg: {} }),

    // The review step's gap button. Without a server (`npm run dev`) it keeps the sample answers.
    gapLabel: !accounts.canFill ? "Fill the gaps with sample answers" : s.fillBusy ? "Suggesting answers…" : "Suggest answers for the gaps",
    gapBusy: !!s.fillBusy,
    ...(accounts.canFill ? { fillSample: () => fillGaps(app) } : {}),
  };
}
