import assert from "node:assert/strict";
import { test } from "node:test";
import { applyFill, blank, suggestedKeys } from "./fill.js";

const empty = () => ({ f: { name: "", desc: "", imagery: "" }, tone: [], users: [], brandsD: [], sl: { warmth: 50, energy: 50, serious: 50, detail: 50 }, looks: {} });
const after = (state, patch) => ({ ...state, ...patch });

test("suggestions fill empty answers and are remembered as suggestions", () => {
  const state = empty();
  const { patch, filled } = applyFill(state, { f: { name: "Ferra", imagery: "Steel mills." }, tone: ["Sturdy"], sl: { detail: 75 } });
  assert.equal(filled, 4);
  assert.deepEqual([patch.f.name, patch.f.imagery, patch.tone], ["Ferra", "Steel mills.", ["Sturdy"]]);
  assert.deepEqual(patch.sl, { warmth: 50, energy: 50, serious: 50, detail: 75 });
  assert.deepEqual(suggestedKeys(after(state, patch)).sort(), ["f.imagery", "f.name", "sl", "tone"]);
});

test("users and disliked brands are filled like any other list, and never over the person's own", () => {
  const users = [{ who: "Site foremen", describe: "", problem: "Late steel.", short: "" }];
  const brandsD = [{ name: "Acme", why: "Too loud." }];
  const { patch, filled } = applyFill(empty(), { users, brandsD });
  assert.equal(filled, 2);
  assert.deepEqual([patch.users, patch.brandsD], [users, brandsD]);

  const mine = { ...empty(), users: [{ who: "Buyers", describe: "", problem: "", short: "" }] };
  const again = applyFill(mine, { users, brandsD });
  assert.equal(again.filled, 1);
  assert.equal(again.patch.users, undefined);
});

test("a middle the person chose is kept, and the sliders a fill sets read as answered", () => {
  assert.equal(applyFill({ ...empty(), slSet: { warmth: true } }, { sl: { energy: 75 } }).filled, 0);
  assert.deepEqual(applyFill(empty(), { sl: { energy: 75, detail: 50 } }).patch.slSet, { energy: true, detail: true });
});

test("sliders moved by the person are kept; a project saved before the detail slider still counts as untouched", () => {
  assert.equal(applyFill({ ...empty(), sl: { warmth: 25, energy: 50, serious: 50, detail: 50 } }, { sl: { energy: 75 } }).filled, 0);
  const { patch, filled } = applyFill({ ...empty(), sl: { warmth: 50, energy: 50, serious: 50 } }, { sl: { energy: 75 } });
  assert.equal(filled, 1);
  assert.deepEqual(patch.sl, { warmth: 50, energy: 75, serious: 50, detail: 50 });
});

test("an answer the person typed is never replaced", () => {
  const state = { ...empty(), f: { name: "My name", desc: "" }, tone: ["Bold"] };
  const { patch, filled } = applyFill(state, { f: { name: "Ferra", desc: "Makes steel." }, tone: ["Sturdy"] });
  assert.equal(filled, 1);
  assert.deepEqual([patch.f.name, patch.f.desc, patch.tone], ["My name", "Makes steel.", undefined]);
});

test("running it again refreshes untouched suggestions but keeps edited ones", () => {
  let state = empty();
  state = after(state, applyFill(state, { f: { name: "Ferra", desc: "Makes steel." } }).patch);
  state = { ...state, f: { ...state.f, desc: "Makes steel, edited by me." } };

  const { patch, filled } = applyFill(state, { f: { name: "Ferra Inc", desc: "A new description." } });
  assert.equal(filled, 1);
  assert.deepEqual([patch.f.name, patch.f.desc], ["Ferra Inc", "Makes steel, edited by me."]);
  assert.deepEqual(suggestedKeys(after(state, patch)), ["f.name"]);
});

test("confirmed answers count as the person's own", () => {
  let state = empty();
  state = after(state, applyFill(state, { f: { name: "Ferra" } }).patch);
  state = { ...state, sugg: {} }; // What "Confirm all" does.
  const { patch, filled } = applyFill(state, { f: { name: "Something else" } });
  assert.equal(filled, 0);
  assert.equal(patch.f.name, "Ferra");
});

test("an answer of only spaces counts as empty, so a suggestion can fill it", () => {
  assert.ok([undefined, "", "   ", "\n ", [], {}].every(blank));
  assert.ok(!["a", " a ", ["x"], { 0: "a" }].some(blank));
  const { patch, filled } = applyFill({ ...empty(), f: { name: "     ", desc: "" } }, { f: { name: "Ferra" } });
  assert.equal(filled, 1);
  assert.equal(patch.f.name, "Ferra");
});
