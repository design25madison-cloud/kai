// Needs a Postgres to talk to (PGHOST and friends). Run with: npm test
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import pg from "pg";
import { contrast } from "../src/app/color.js";
import { FONTS } from "../src/app/edits.js";
import { createApp, SCHEMA } from "./app.js";
import { APPROVED, DIRECTIONS_PER_DAY, SYSTEM, checkAnswer, checkFonts, checkGuidance, checkPalette, checkRegen } from "./directions.js";

const pool = new pg.Pool();
const run = randomUUID();
const ana = `ana-${run}@test`;
const ben = `ben-${run}@test`;
let server, base, project;

// The model answers from this list, one per call.
const asked = [];
let answers = [];
const cloud = { generate: async (request) => { asked.push(request); const a = answers.shift(); if (a instanceof Error) throw a; return a; } };

before(async () => {
  await pool.query(SCHEMA);
  server = createApp({ pool, cloud, identify: async (req) => req.get("x-test-user") || null }).listen(0);
  base = `http://localhost:${server.address().port}/api`;
  project = (await call(ana, "POST", "/projects", { data: {} })).body.id;
});
after(async () => {
  await pool.query("delete from projects where owner in ($1, $2)", [ana, ben]);
  await pool.query("delete from fills where owner in ($1, $2)", [ana, ben]);
  server.close();
  await pool.end();
});

async function call(user, method, path, body) {
  const res = await fetch(base + path, { method, headers: { "x-test-user": user, "Content-Type": "application/json" }, body: body && JSON.stringify(body) });
  return { status: res.status, body: await res.json() };
}

// A model answer that passes every check: option 1 serif + sans, options 2 and 3 sans + sans.
const palette = (primary, extra = {}) => ({
  palette: [
    { role: "Primary", name: "Harbor", hex: primary, share: 20 },
    { role: "Background", name: "Linen", hex: "#F6F3EE", share: 45 },
    { role: "Light neutral", name: "Sand", hex: "#E8E4DC", share: 10 },
    { role: "Mid neutral", name: "Stone", hex: "#9A958C", share: 5 },
    { role: "Dark neutral", name: "Ink", hex: "#1E2124", share: 20 },
  ],
  buttonColor: primary,
  ...extra,
});
const PAIRS = [["Fraunces", "Inter Tight"], ["Space Grotesk", "Work Sans"], ["Syne", "Karla"]];
const fonts = ([h, b], w = "calm, clear") => ({ headingFont: h, bodyFont: b, pairingWords: w });
const option = (k, primary) => ({
  name: `Option ${k + 1} name`, moodWords: ["calm", "steady", "warm"], ...palette(primary), hasHighlight: false, highlightReason: "",
  categoryFit: "Stands out: the category is all navy.", imageSearchTerms: ["sea fog", "linen", "slate roof"], ...fonts(PAIRS[k]), serifReason: "", leftOut: "",
});
const good = () => ({ options: [option(0, "#1F4E79"), option(1, "#5B3A8C"), option(2, "#8C4A1F")] });
const brief = { name: "Ferra", tone: ["Sturdy", "Precise"], avoidVisuals: "neon", keep: [], avoidColors: [] };
const ok = { avoidedBy: () => null, keep: null };

test("both instruction files go to the model word for word, with the brief and the approved fonts", async () => {
  asked.length = 0;
  answers = [good()];
  const res = await call(ana, "POST", `/projects/${project}/directions`, { brief });
  assert.equal(res.status, 200);
  assert.equal(asked.length, 1);
  for (const file of ["color.md", "typography.md"]) assert.ok(asked[0].system.includes(readFileSync(new URL(`./instructions/${file}`, import.meta.url), "utf8")), file);
  assert.ok(asked[0].ask.includes('Tone of name: ["Sturdy","Precise"]') && asked[0].ask.includes('Visuals to avoid: "neon"'));
  assert.ok(asked[0].ask.includes(`Approved fonts: ${APPROVED.join(", ")}`));
  // The fonts the typography file names under "Fonts to avoid" are off the list.
  assert.deepEqual(FONTS.filter((f) => !APPROVED.includes(f)), ["Fredoka", "Nunito", "Quicksand"]);
  const o = res.body.options[0];
  assert.deepEqual([o.name, o.moods, o.fit, o.pairing], ["Option 1 name", ["calm", "steady", "warm"], "Stands out: the category is all navy.", { heading: "Fraunces", body: "Inter Tight", wordmark: "Fraunces", words: "calm, clear" }]);
  assert.deepEqual([o.palette.colors.map((c) => c.hex), o.palette.button], [["#1F4E79", "#F6F3EE", "#E8E4DC", "#9A958C", "#1E2124"], "#1F4E79"]);
  assert.ok(!/alternate/i.test(JSON.stringify(asked[0].schema)), "one palette and one pairing per option");
});

test("what code can repair is repaired without asking again: contrast, shares, pure white, the kept color", async () => {
  asked.length = 0;
  const a = good(), p = a.options[1].palette;
  a.options[1].buttonColor = "#9FC3E8"; // White text on it is far below 4.5:1.
  p[1].hex = "#FFFFFF";
  p[1].share = 35; // The shares now add up to 90.
  answers = [a];
  const res = await call(ana, "POST", `/projects/${project}/directions`, { brief: { ...brief, keep: ["#c0392b"] } });
  assert.equal(res.status, 200);
  assert.equal(asked.length, 1);
  assert.ok(asked[0].ask.includes("#C0392B is a color to keep"));
  const o = res.body.options[1].palette;
  assert.ok(contrast(o.button, "#FFFFFF") >= 4.5);
  assert.equal(o.colors[1].hex, "#FAFAFA");
  assert.equal(o.colors.reduce((n, c) => n + c.share, 0), 100);
  // The kept color leads option 1 as typed.
  assert.equal(res.body.options[0].palette.colors[0].hex, "#C0392B");
  assert.equal(res.body.options[2].palette.colors[0].hex, "#8C4A1F");
});

test("a font off the list or an avoided color goes back to the model once, with the problems", async () => {
  asked.length = 0;
  const a = good();
  a.options[0].bodyFont = "Nunito";
  a.options[2].headingFont = "Comic Sans";
  answers = [a, good()];
  let res = await call(ana, "POST", `/projects/${project}/directions`, { brief });
  assert.equal(res.status, 200);
  assert.equal(asked.length, 2);
  assert.match(asked[1].ask, /Your last answer was:\n\{"options"/);
  assert.match(asked[1].ask, /- Option 1, font pairing: "Nunito" is not on the approved font list\./);
  assert.match(asked[1].ask, /- Option 3, font pairing: "Comic Sans" is not on the approved font list\./);

  asked.length = 0;
  answers = [good(), good()];
  res = await call(ana, "POST", `/projects/${project}/directions`, { brief, avoid: [{ hex: "#5b3a8c", name: "purple" }] });
  assert.equal(res.status, 502); // The second answer has the same purple.
  assert.equal(asked.length, 2);
  assert.match(asked[1].ask, /Option 2, palette: the primary #5B3A8C is too close to purple, which is on the brief's avoid list\./);
});

test("two failed answers, or no answer, give an error that doesn't count against the daily limit", async () => {
  const uses = async () => (await pool.query("select count(*)::int as n from fills where owner = $1 and kind = 'directions'", [ana])).rows[0].n;
  const before = await uses();
  const bad = good();
  bad.options.pop();
  answers = [bad, bad];
  let res = await call(ana, "POST", `/projects/${project}/directions`, { brief });
  assert.deepEqual([res.status, res.body.error], [502, "The AI's directions didn't pass the checks."]);
  answers = [new Error("quota")];
  res = await call(ana, "POST", `/projects/${project}/directions`, { brief });
  assert.deepEqual([res.status, res.body.error], [502, "The AI service didn't answer."]);
  assert.equal(await uses(), before);
});

test("another person's project is refused, and the daily limit is the route's own", async () => {
  answers = [good()];
  assert.equal((await call(ben, "POST", `/projects/${project}/directions`, { brief })).status, 404);
  assert.equal((await call(ana, "POST", `/projects/${project}/directions`, {})).status, 400);
  await pool.query("insert into fills (owner, kind) select $1, 'edit' from generate_series(1, $2::int)", [ana, DIRECTIONS_PER_DAY]);
  assert.equal((await call(ana, "POST", `/projects/${project}/directions`, { brief })).status, 200, "edits don't use it up");
  await pool.query("insert into fills (owner, kind) select $1, 'directions' from generate_series(1, $2::int)", [ana, DIRECTIONS_PER_DAY]);
  const res = await call(ana, "POST", `/projects/${project}/directions`, { brief });
  assert.equal(res.status, 429);
  assert.match(res.body.error, /limit of 60 AI generations/);
  assert.equal((await call(ana, "POST", `/projects/${project}/directions/regenerate`, { brief, part: "type", option: 1 })).status, 429, "Regenerate shares it");
  await pool.query("delete from fills where owner = $1", [ana]);
});

test("checkPalette: repairs contrast both ways, shares, pure white and black; reports what it can't fix", () => {
  const problems = [];
  const p = palette("#9FC3E8");
  p.palette[1].hex = "#5A5A5A"; // Dark text on a mid grey background.
  p.palette[4].hex = "#000000";
  p.palette.forEach((c) => { c.share = 10; });
  const out = checkPalette(p, "P", ok, problems);
  assert.deepEqual(problems, []);
  const [, bg, , , dark] = out.colors;
  assert.equal(dark.hex, "#141414");
  assert.ok(contrast(dark.hex, bg.hex) >= 4.5 && contrast(out.button, "#FFFFFF") >= 4.5);
  assert.deepEqual(out.colors.map((c) => c.share), [20, 20, 20, 20, 20]);

  const shape = (edit) => { const q = palette("#1F4E79"); edit(q.palette); const pr = []; return [checkPalette(q, "P", ok, pr), pr]; };
  assert.deepEqual(shape((c) => c.push({ role: "Primary", name: "Two", hex: "#123456", share: 0 })), [null, ["P: use exactly one Primary, Background, Light neutral and Dark neutral, and at most one Mid neutral and one Highlight."]]);
  assert.deepEqual(shape((c) => c.splice(2, 2)), [null, ["P: it has 3 colors; use 4 to 6.", "P: use exactly one Primary, Background, Light neutral and Dark neutral, and at most one Mid neutral and one Highlight."]]);
  assert.deepEqual(shape((c) => { c[0].hex = "blue"; }), [null, ['P: "BLUE" is not a 6-digit hex code.']]);
  const avoided = [];
  checkPalette(palette("#1F4E79"), "P", { avoidedBy: (hex) => (hex === "#E8E4DC" ? "beige" : null), keep: null }, avoided);
  assert.deepEqual(avoided, ["P: the light neutral #E8E4DC is too close to beige, which is on the brief's avoid list."]);
});

test("checkPalette: a mid-grey Dark neutral never turns the Background dark", () => {
  for (const [dark, bg] of [["#777777", "#F5F5F5"], ["#708090", "#F4F1EA"]]) {
    const p = palette("#1F4E79"), problems = [];
    p.palette[4].hex = dark;
    p.palette[1].hex = bg;
    const out = checkPalette(p, "P", ok, problems);
    const [, b, , , d] = out.colors;
    assert.deepEqual(problems, []);
    assert.ok(contrast(b.hex, "#000000") > contrast(d.hex, "#000000"), `${dark} on ${bg}: the background stays the lighter one (got ${b.hex} under ${d.hex})`);
    assert.ok(contrast(d.hex, b.hex) >= 4.5);
  }
});

test("checkPalette: on option 1, a Primary the designer locked keeps its own button, not the kept color", () => {
  const p = palette("#0A7F5A"), problems = [];
  const out = checkPalette(p, "P", { avoidedBy: () => null, keep: "#1F4E79", locked: [{ role: "Primary", hex: "#0A7F5A" }] }, problems);
  assert.deepEqual(problems, []);
  assert.deepEqual([out.colors[0].hex, out.button], ["#0A7F5A", "#0A7F5A"]);
  // Not locked: the kept color still leads, button and all.
  const kept = checkPalette(palette("#0A7F5A"), "P", { avoidedBy: () => null, keep: "#1F4E79" }, []);
  assert.deepEqual([kept.colors[0].hex, kept.button], ["#1F4E79", "#1F4E79"]);
});

test("checkFonts and checkAnswer: approved fonts, no sans heading on a serif body, a mix of pairing types", () => {
  const pr = [];
  checkFonts(fonts(["Inter Tight", "Fraunces"]), "F", pr);
  checkFonts(fonts(["Fraunces", "Poppins"]), "G", pr);
  assert.deepEqual(pr, ["F: a sans heading (Inter Tight) with a serif body (Fraunces) isn't allowed.", 'G: "Poppins" is not on the approved font list.']);

  assert.deepEqual(checkAnswer(good(), ok).problems, []);
  // A term picturing a business is dropped; with fewer than 3 left the model is asked again.
  const shop = good();
  shop.options[0].imageSearchTerms = ["sea fog", "linen", "slate roof", "market stall"];
  assert.deepEqual([checkAnswer(shop, ok).options[0].searchTerms, checkAnswer(shop, ok).problems], [["sea fog", "linen", "slate roof"], []]);
  shop.options[0].imageSearchTerms = ["sea fog", "office desk", "market stall"];
  assert.match(checkAnswer(shop, ok).problems[0], /^Option 1: give 3 to 5 image search terms/);
  const same = good();
  same.options.forEach((o) => Object.assign(o, fonts(["Space Grotesk", "Work Sans"])));
  assert.deepEqual(checkAnswer(same, ok).problems, ["All three options pair sans + sans; use at least 2 different pairing types across them."]);
  const serifs = good();
  [0, 1].forEach((k) => Object.assign(serifs.options[k], fonts(["Fraunces", "Newsreader"]), { serifReason: k ? "" : "Literary." }));
  assert.deepEqual(checkAnswer(serifs, ok).problems, ["Option 2: explain why its pairing is serif + serif.", "Use serif + serif for at most one option."]);
  const thin = good();
  Object.assign(thin.options[2], { moodWords: ["calm"], categoryFit: "" });
  assert.deepEqual(checkAnswer(thin, ok).problems, ["Option 3: give 3 to 5 mood words.", "Option 3: say in one sentence whether it fits in with or stands out from the category, and why."]);
  assert.match(SYSTEM, /^You are the color and typography designer inside KAI/);
});

// What the browser sends to regenerate option 2 (see BrandApp.regenWithModel).
const regen = (part, extra = {}) => ({
  brief, part, option: 1, name: "Option 2 name", moods: ["calm", "steady"],
  others: [{ name: "Option 1 name", colors: [{ role: "Primary", hex: "#1F4E79" }], heading: "Space Grotesk", body: "Work Sans" }, { name: "Option 3 name", colors: [{ role: "Primary", hex: "#8C4A1F" }], heading: "Syne", body: "Karla" }],
  shown: part === "palette" ? [palette("#5B3A8C").palette.map((c) => c.hex)] : [["Space Grotesk", "Work Sans"]],
  locked: [], ...extra,
});

test("Regenerate a palette: locked colors come back in place, and a repeat goes back to the model", async () => {
  asked.length = 0;
  const repeat = palette("#5B3A8C"), fresh = palette("#2D5A3D");
  fresh.palette[4].hex = "#2A2A2A"; // The model changed the locked dark neutral: code puts it back.
  answers = [repeat, fresh];
  const res = await call(ana, "POST", `/projects/${project}/directions/regenerate`, regen("palette", { locked: [{ role: "Dark neutral", hex: "#1E2124" }] }));
  assert.equal(res.status, 200);
  assert.equal(asked.length, 2);
  assert.ok(asked[0].ask.includes('Regenerate only the palette and button color of option 2, "Option 2 name"') && asked[0].ask.includes('"heading":"Syne"') && asked[0].ask.includes('[{"role":"Dark neutral","hex":"#1E2124"}]'));
  assert.ok(asked[0].system.includes(readFileSync(new URL("./instructions/color.md", import.meta.url), "utf8")));
  assert.match(asked[1].ask, /- The palette repeats one this option already showed\./);
  assert.deepEqual([res.body.colors.map((c) => c.hex), res.body.button], [["#2D5A3D", "#F6F3EE", "#E8E4DC", "#9A958C", "#1E2124"], "#2D5A3D"]);
});

test("Regenerate a pairing keeps the mix of pairing types across the options; twice wrong says nothing new could be made", async () => {
  asked.length = 0;
  answers = [fonts(["Manrope", "Karla"]), { ...fonts(["Fraunces", "Inter Tight"], "warm, bookish") }];
  let res = await call(ana, "POST", `/projects/${project}/directions/regenerate`, regen("type"));
  assert.deepEqual([res.status, res.body], [200, { heading: "Fraunces", body: "Inter Tight", words: "warm, bookish" }]);
  assert.match(asked[1].ask, /All three options pair sans \+ sans/);

  const uses = async () => (await pool.query("select count(*)::int as n from fills where owner = $1 and kind = 'directions'", [ana])).rows[0].n;
  const before = await uses();
  answers = [fonts(["Space Grotesk", "Work Sans"]), fonts(["Space Grotesk", "Work Sans"])];
  res = await call(ana, "POST", `/projects/${project}/directions/regenerate`, regen("type"));
  assert.deepEqual([res.status, res.body.error], [422, "Nothing new could be made for the typography. Try again, or change it by hand."]);
  assert.equal(await uses(), before);
  assert.equal((await call(ana, "POST", `/projects/${project}/directions/regenerate`, regen("type", { option: 5 }))).status, 400);
  assert.equal((await call(ben, "POST", `/projects/${project}/directions/regenerate`, regen("type"))).status, 404);
});

test("checkRegen: a sans heading on a serif body and avoided colors are problems; locked colors are never moved by repairs", () => {
  const r = regen("palette", { locked: [{ role: "Background", hex: "#5A5A5A" }, { role: "Dark neutral", hex: "#3A3A3A" }], shown: [] });
  const out = checkRegen(palette("#2D5A3D"), r, ok);
  assert.deepEqual(out.problems, [], "two locked colors that fail together are the designer's choice");
  assert.deepEqual([out.result.colors[1].hex, out.result.colors[4].hex], ["#5A5A5A", "#3A3A3A"]);
  assert.deepEqual(checkRegen(fonts(["Inter Tight", "Fraunces"]), regen("type"), ok).problems, ["The font pairing: a sans heading (Inter Tight) with a serif body (Fraunces) isn't allowed.", "All three options pair sans + sans; use at least 2 different pairing types across them."]);
  assert.deepEqual(checkRegen(palette("#2D5A3D"), regen("palette"), { avoidedBy: (h) => (h === "#2D5A3D" ? "green" : null), keep: null }).problems.length, 2); // The primary and the button.
});

test("copy guidance: one line per sent trait, matched by its words; a missing, long or banned line is dropped without a problem", () => {
  const traits = [[["Clear", "dry"], ["Bold", "loud"], ["Warm", "soft"], ["Calm", "flat"]], [], []];
  const answer = good();
  answer.options[0].traitGuidance = [
    { yes: "clear", no: "Dry", how: "  Lead with the number,\n then say what it means. " },
    { yes: "Bold", no: "loud", how: "Never sound cheap." },
    { yes: "Calm", no: "flat", how: "word ".repeat(31) },
    { yes: "Invented", no: "trait", how: "Not asked for." },
  ];
  const checked = checkAnswer(answer, { ...ok, traits, banned: ["cheap"] });
  assert.deepEqual(checked.problems, []);
  assert.deepEqual(checked.options.map((o) => o.guidance), [[["Clear", "dry", "Lead with the number, then say what it means."]], [], []]);
  // An old browser sends no traits: no guidance, nothing fails.
  assert.deepEqual(checkAnswer(good(), ok).options[0].guidance, []);
  assert.deepEqual(checkGuidance("nonsense", [["Clear", "dry"]]), []);
});
