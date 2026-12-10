import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, mock, test } from "node:test";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

// BrandApp is JSX and its imports need Vite, so it's loaded through Vite's SSR loader, with
// stand-ins for the browser: a photo search that answers per `net`, and photos whose colors come
// from their URL and `net.hue`. Each boot() is a fresh set of modules, like another browser.
const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const net = { set: 1, hue: 0, hang: false, fail: false };
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
globalThis.window = globalThis;
Object.assign(window, { scrollTo() {}, addEventListener() {}, removeEventListener() {} });
const ixid = "M3w2NTM0NzR8MHwxfHNlYXJjaHwxfHxsYWtlfGVufDB8fHx8MTcxOTk0MjM0Nnww";
globalThis.fetch = async (url) => {
  if (net.hang) return new Promise(() => {});
  if (net.fail) throw new TypeError("Failed to fetch");
  const q = new URL(url, "http://x").searchParams.get("query") || "x", id = q.replace(/\W/g, "") + net.set;
  // Shaped and sized like a real Unsplash answer, so the stored size measured below is realistic.
  const photo = { id, width: 4000, height: 3000, urls: { regular: `https://images.unsplash.com/photo-1501785888041-${id}?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=${ixid}&ixlib=rb-4.0.3&q=80&w=1080` },
    user: { name: "Photographer Name", links: { html: "https://unsplash.com/@photographer" } }, links: { html: `https://unsplash.com/photos/some-photo-${id}`, download_location: `https://api.unsplash.com/photos/${id}/download?ixid=${ixid}` } };
  return { ok: true, status: 200, json: async () => ({ results: [photo] }) };
};
globalThis.Image = class { set src(v) { this._src = v; setTimeout(() => this.onload(), 0); } get src() { return this._src; } };
const hash = (s) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 360, 7);
const canvas = () => {
  let src = "";
  return { getContext: () => ({ drawImage: (img) => { src = img.src; }, getImageData: () => {
    const [h, data] = [(hash(src) + net.hue) % 360, new Uint8ClampedArray(40 * 40 * 4)];
    const f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (0.5 - 0.4 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
    for (let i = 0; i < data.length; i += 4) data.set(i < data.length / 2 ? [f(0), f(8), f(4), 255] : [236, 232, 226, 255], i); // Half a vivid color, half a pale neutral.
    return { data };
  } }) };
};
globalThis.document = { fonts: { add() {}, load: () => Promise.resolve() }, createElement: (tag) => (tag === "canvas" ? canvas() : { dataset: {}, style: {} }), head: { appendChild() {} }, querySelector: () => null };
globalThis.FontFace = class { load() { return Promise.resolve(this); } };

const servers = [];
after(() => Promise.all(servers.map((s) => s.close())));
async function boot() {
  const server = await createServer({ root: ROOT, configFile: ROOT + "vite.config.js", server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: "custom", logLevel: "error" });
  servers.push(server);
  const load = (p) => server.ssrLoadModule(p);
  const [{ default: BrandApp }, gen, refs, projects, accounts, exports, deck] = await Promise.all(["/src/app/BrandApp.jsx", "/src/app/generate.js", "/src/app/referenceImages.js", "/src/app/projects.js", "/src/app/accounts.js", "/src/app/exports.js", "/src/app/deck.js"].map(load));
  // React's part: render after every change, then componentDidUpdate.
  const make = (state) => {
    const app = new BrandApp({});
    app.setState = function (p) { const prev = this.state; this.state = { ...prev, ...(typeof p === "function" ? p(prev) : p) }; this.vm = this.renderVals(); this.componentDidUpdate({}, prev); };
    app.forceUpdate = function () { this.vm = this.renderVals(); this.componentDidUpdate({}, this.state); };
    app.regenAssets = () => null; // No fonts or photos download here; the test of the wait puts its own in.
    app.componentDidMount();
    if (state) app.setState(state);
    return app;
  };
  return { make, gen, refs, projects, accounts, exports, deck };
}
const until = async (ok, what) => { for (let n = 0; n < 500; n++) { if (ok()) return; await new Promise((r) => setTimeout(r, 10)); } assert.fail("timed out waiting for " + what); };
const shown = (app) => app.opts().slice(0, 3).map((_, k) => app.optionData(k).colors.map((c) => c.show));
// Postgres jsonb, where the hosted server keeps projects, gives keys back in its own order.
const sortKeys = (v) => (Array.isArray(v) ? v.map(sortKeys) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().reverse().map((k) => [k, sortKeys(v[k])])) : v);

let first; // The project from the first test, saved, as later visits load it.
const brief = (make) => {
  const app = make();
  const smp = app.sampleState();
  return Object.assign(smp, { f: Object.assign(app.blankF(), smp.f, { diffFeel: "Faster" }), users: [{ who: "Auditors", describe: "Auditors", problem: "Slow audits", short: "Slow audits" }], domains: ["ferra.example"] });
};

test("directions are stored once the photos they read have landed, and another visit shows them as stored", async () => {
  Object.assign(net, { set: 1, hue: 0 });
  store.clear();
  const a = await boot();
  const app = a.make();
  app.setState(Object.assign(brief(a.make), { screen: "out" }));
  assert.equal(app.state.dirs, null, "nothing is stored while photo searches and color reads are still running");
  await until(() => app.state.dirs, "the directions to be stored");
  assert.equal(app.state.dirs.v, a.gen.GEN_VERSION);
  const before = shown(app), labels = Object.keys(app.state.dirs.images);
  assert.ok(labels.length > 0, "searched photos are stored with the directions");
  first = sortKeys(JSON.parse(JSON.stringify(app.state)));

  // Another browser, a week later: the search now finds other photos, with other colors.
  Object.assign(net, { set: 2, hue: 140 });
  store.clear();
  const b = await boot();
  const reopened = b.make(Object.assign({}, first, { screen: "out" }));
  assert.deepEqual(shown(reopened), before, "the stored palettes are shown");
  const css = b.exports.tokensCss(reopened.current(), b.exports.ALL_SECTIONS);
  assert.ok(before[reopened.state.option].every((hex) => css.includes(hex)), "exports use the stored palette");
  const label = labels.find((l) => !b.refs.curatedImage(l)); // One with no hand-picked photo to fall back on.
  assert.equal(b.refs.referenceImage(label).src, first.dirs.images[label].src, "the stored photo is shown, not the new search result");
  // A hand-picked photo the project showed (so no search result was stored for it) stays, though Unsplash has one now.
  const picked = Object.keys(JSON.parse(readFileSync(ROOT + "src/app/referenceImages.json", "utf8"))).find((l) => !first.dirs.images[l]);
  assert.equal(b.refs.referenceImage(picked).source, "Wikimedia Commons");
  // A stored photo that no longer loads falls back to searching again.
  b.refs.brokenImage(first.dirs.images[label].src);
  await until(() => b.refs.referenceImage(label) && /-\w+2\?/.test(b.refs.referenceImage(label).src), "the photo to be searched again");
  assert.deepEqual(shown(reopened), before, "a broken photo doesn't move the stored palette");

  // Without the stored copy, the same project would now come out differently.
  const live = b.make(Object.assign({}, first, { screen: "out", dirs: null }));
  await until(() => live.state.dirs, "the live directions to be stored");
  assert.notDeepEqual(shown(live), before);
});

test("a stored copy with another version is ignored and stored again", async () => {
  const a = await boot();
  const old = JSON.parse(JSON.stringify(first.dirs));
  old.v = a.gen.GEN_VERSION + 1;
  old.directions.forEach((d) => d.palettes.forEach((p) => { p[0][1] = "#123456"; }));
  delete old.directions[0].palettes; // A shape this build can't read: rendering it would throw.
  const app = a.make(Object.assign({}, first, { screen: "out", dirs: old }));
  assert.ok(shown(app).every((p) => p[0] !== "#123456"), "computed live instead");
  await until(() => app.state.dirs.v === a.gen.GEN_VERSION, "the directions to be stored again");
  assert.ok(app.state.dirs.directions[0].palettes.length > 0);
});

test("Generate replaces the stored copy; Back to results works after a reload while the answers are unchanged", async () => {
  const a = await boot();
  const tampered = JSON.parse(JSON.stringify(first.dirs));
  tampered.directions.forEach((d) => d.palettes.forEach((p) => { p[0][1] = "#123456"; }));
  const app = a.make(Object.assign({}, first, { screen: "brief", step: 5, dirs: tampered }));
  assert.ok(app.vm.canReturn, "Back to results is offered after a reload");
  app.vm.backToResults();
  assert.equal(app.optionData(0).colors[0].show, "#123456", "the stored copy is what's shown");
  app.setState({ screen: "brief", f: Object.assign({}, app.state.f, { name: "Ferro" }) });
  assert.equal(app.vm.canReturn, false, "changed answers need Generate");
  app.setState({ f: Object.assign({}, app.state.f, { name: first.f.name }) });

  let tick;
  const realInterval = globalThis.setInterval;
  globalThis.setInterval = (fn) => { tick = fn; return 0; };
  try { app.vm.generate(); } finally { globalThis.setInterval = realInterval; }
  assert.equal(app.state.dirs, null, "Generate drops the stored copy");
  for (let k = 0; k < 5; k++) tick();
  assert.equal(app.state.screen, "out");
  await until(() => app.state.dirs, "the new directions to be stored");
  assert.ok(shown(app).every((p) => p[0] !== "#123456"), "fresh directions from the answers");
  assert.deepEqual(app.state.dirs.directions, JSON.parse(JSON.stringify(a.gen.generateDirections(app.state, (h, t) => app.adjust(h, t)).directions)));
});

test("lookups that fail, or never finish, don't keep a project from being stored", async () => {
  net.fail = true;
  store.clear();
  let a = await boot();
  let app = a.make(Object.assign({}, first, { screen: "out", dirs: null }));
  await until(() => app.state.dirs, "the directions to be stored after failed searches");
  net.fail = false;

  net.hang = true;
  store.clear();
  a = await boot();
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    app = a.make(Object.assign({}, first, { screen: "out", dirs: null }));
    mock.timers.tick(29000);
    assert.equal(app.state.dirs, null, "still live while searches might land");
    mock.timers.tick(1000);
    assert.equal(app.state.dirs.v, a.gen.GEN_VERSION, "stored after 30 seconds");
  } finally {
    mock.timers.reset();
    net.hang = false;
  }
});

test("the stored copy survives a save and a reload unchanged, and stays small", async (t) => {
  store.clear();
  const a = await boot();
  const user = await a.accounts.logIn("test@example.com");
  const app = a.make({ user, screen: "projects" });
  a.projects.projectVals(app).newProject();
  await until(() => app.state.projectId, "the project to be created");
  app.setState(Object.assign({}, first, { user, projectId: app.state.projectId, projects: [], screen: "out" }));
  await a.projects.saveNow(app);

  const again = a.make({ user, screen: "projects", projects: [{ id: app.state.projectId, name: "Ferra", updatedAt: 1 }] });
  a.projects.projectVals(again).cards[0].open();
  await until(() => again.state.projectId, "the project to open");
  assert.deepEqual(again.state.dirs, first.dirs);
  assert.deepEqual(shown(again), shown(app));
  const card = (await a.accounts.listProjects(user.id))[0];
  assert.deepEqual(card.swatches, app.current().colors.map((c) => c.show), "the project card shows the stored palette");

  const data = (await a.accounts.loadProject(user.id, app.state.projectId)).data, size = (x) => new TextEncoder().encode(JSON.stringify(x)).length;
  t.diagnostic(`saved project ${size(data)} bytes: directions ${size(data.dirs.directions)}, photos ${size(data.dirs.images)} (${Object.keys(data.dirs.images).length})`);
  assert.ok(size(data) < 60000, "small enough for the save made while a tab closes");
});

test("a hand edit renames the color, says it locked it, and undoes in one step; the mix says when its option changed", async () => {
  const a = await boot();
  mock.timers.enable({ apis: ["setTimeout"] }); // The toasts' timers.
  try {
    // As a brief for field users gets it.
    const dirs = JSON.parse(JSON.stringify(first.dirs));
    dirs.directions[first.option].primaryReasons.push({ layer: "Audience", text: "For field and operational users, white text on the primary reaches AAA (7:1)." });
    const app = a.make(Object.assign({}, first, { screen: "out", edit: "palette", dirs }));
    const i = app.state.option, k = app.current().colors.findIndex((c) => c.role === "Primary"), before = app.state.ov[i];
    const type = (v) => app.current().colors[k].setHex({ target: { value: v } });
    type("#C8"); type("#C8421E");
    const c = app.current().colors[k];
    assert.deepEqual([c.show, c.name, c.locked], ["#C8421E", a.gen.colorName(a.gen.hexToHsl("#C8421E")), true]);
    assert.equal(app.vm.toast, "Primary color changed. Locked because you edited it.");
    assert.ok(app.current().primaryReasons.some((r) => r.text.includes(`is ${a.gen.contrast("#C8421E", "#FFFFFF").toFixed(2)}:1, short of AAA`)), "the AAA claim gives the real ratio");
    app.vm.doUndo();
    assert.deepEqual(app.state.ov[i], before, "one Undo goes back to before the first keystroke");

    app.setState({ mixPick: { word: 0, palette: 1, type: 0, refs: 0, voice: 0 } });
    app.vm.createMix();
    assert.deepEqual(app.vm.mixStale, {});
    app.setState({ option: 1 });
    app.current().colors[0].setHex({ target: { value: "#123456" } });
    app.setState({ option: 3 });
    assert.deepEqual(app.vm.mixStale, { palette: "Option 2's palette has changed since you made this mix." });
    app.vm.updateMix();
    assert.deepEqual([app.vm.mixStale, app.current().colors[0].show], [{}, "#123456"]);
  } finally {
    mock.timers.reset();
  }
});

test("removing an accent gives its share to the Surface, renders everywhere, is saved, undoes, and leaves the exports", async () => {
  const a = await boot();
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const dirs = JSON.parse(JSON.stringify(first.dirs));
    // A core gradient on a primary hero, as the Transformer gives, so the gradient reads the accents too.
    dirs.directions.forEach((d) => { d.gradient = "core"; d.look = Object.assign({}, d.look, { hero: "primary" }); });
    const app = a.make(Object.assign({}, first, { screen: "out", dirs }));
    const i = app.state.option, before = app.current(), total = (d) => d.colors.reduce((n, c) => n + c.ratio, 0);
    const rows = (d) => d.colors.map((c) => [c.role, c.show, c.ratio]);
    for (const role of ["Primary", "Surface", "Neutral dark", "Neutral light"]) assert.equal(before.colors.find((c) => c.role === role).remove, null, role + " can't be removed");
    assert.ok(before.colors.filter((c) => /^Accent/.test(c.role)).every((c) => c.remove));
    const gone = before.colors.find((c) => c.role === "Accent"), surface = before.colors.find((c) => c.role === "Surface");
    gone.remove();
    const d = app.current();
    assert.deepEqual(rows(d), rows(before).filter((r) => r[0] !== "Accent").map((r) => (r[0] === "Surface" ? [r[0], r[1], r[2] + gone.ratio] : r)));
    assert.equal(total(d), total(before));
    assert.equal(app.vm.toast, `${gone.name} removed. Its share went to ${surface.name}.`);
    assert.ok(d.colors.every((c) => !c.locked), "removing locks nothing");
    app.vm.doUndo();
    assert.deepEqual(rows(app.current()), rows(before), "Undo puts it back");
    app.current().colors.find((c) => c.role === "Accent").remove();
    assert.deepEqual(rows(app.current()), rows(d));

    // Exports and the deck leave it out.
    assert.ok(!a.exports.tokensCss(d).includes(gone.show) && !JSON.stringify(a.exports.tokensJson(d)).includes(gone.show));
    assert.deepEqual(a.deck.deckTheme(d, app.state.f).colors.map((c) => c.show), d.colors.map((c) => c.show));

    // Saved and reopened, it stays removed.
    const again = (await boot()).make(Object.assign({}, sortKeys(JSON.parse(JSON.stringify(app.state))), { screen: "out" }));
    assert.deepEqual(rows(again.current()), rows(d));

    // "Your mix" copies the palette as it is now.
    app.setState({ mixPick: { word: i, palette: i, type: i, refs: i, voice: i } });
    app.vm.createMix();
    app.setState({ option: 3 });
    assert.deepEqual(rows(app.current()), rows(d));
    app.setState({ option: i });

    // With every accent gone (here there was one), every option's data still renders, light and dark, in both views.
    while (app.current().colors.some((c) => c.remove)) app.current().colors.find((c) => c.remove).remove();
    for (const darkPrev of [false, true]) for (const view of ["dir", "cmp"]) {
      app.setState({ darkPrev, view });
      [0, 1, 2, 3].forEach((k) => app.optionData(k));
      assert.ok(app.vm.cols || app.vm.cur);
    }
    app.setState({ darkPrev: false, view: "dir" });
    assert.equal(app.current().gradientCss, null);
    assert.equal(app.current().accent, app.current().colors[0].show, "the UI primary falls back to the primary");

    // Regenerate gives a whole palette again.
    app.vm.sec.palette.regen();
    assert.ok(app.current().colors.length >= before.colors.length, "a fresh full palette");
  } finally {
    mock.timers.reset();
  }
});

test("every form answer reaches the AI ask, the exported brief and the answers-changed check", async () => {
  const a = await boot();
  const app = a.make(Object.assign({}, first, { screen: "out" }));
  const base = JSON.parse(JSON.stringify(app.state)), d = app.current();
  const ask = (s) => JSON.stringify(a.gen.modelBrief(s)), brief = (s) => a.exports.claudeMd({ ...s, d }).toLowerCase(), inputs = (s) => app.genInputs.call({ state: s });
  // Every text field on the brief steps is one of the answers (toneIn and bannedIn are add boxes).
  const steps = ["StepGeneral", "StepBranding", "StepCustomer", "StepTone"].map((n) => readFileSync(`${ROOT}src/screens/${n}.jsx`, "utf8")).join("");
  for (const [, k] of steps.matchAll(/name="(\w+)"/g)) if (!["toneIn", "bannedIn"].includes(k)) assert.ok(a.gen.FORM_ANSWERS.includes("f." + k), `f.${k} isn't in FORM_ANSWERS`);
  a.gen.FORM_ANSWERS.forEach((path, n) => {
    const s = JSON.parse(JSON.stringify(base)), [key, field] = path.split("."), mark = `mark${n}q`;
    // Text gets a marker to find (a color, a hex code); a pick or a slider moves to another value, which must show.
    const moved = path === "f.industry" || ["sl", "looks", "lookSl"].includes(key), hex = { keepC: "#1a2b3c", avoidC: "#3c2b1a" }[key];
    if (path === "f.industry") s.f.industry = s.f.industry === "food" ? "software" : "food";
    else if (key === "sl") s.sl[field] = (s.sl[field] ?? 50) < 50 ? 100 : 0;
    else if (key === "looks") s.looks = { ...s.looks, 0: s.looks[0] === "a" ? "b" : "a" };
    else if (key === "lookSl") s.lookSl = { 0: s.looks[0] === "b" ? 4 : 0 };
    else if (hex) s[key] = [hex.toUpperCase()];
    else if (key === "f") s.f[field] = mark;
    else if (field) s[key] = [{ name: "", why: "", who: "", describe: "", problem: "", short: "", [field]: mark }];
    else s[key] = [mark];
    const shows = (text, was) => (moved ? text !== was : text.toLowerCase().includes(hex || mark));
    if (path !== "f.legal" && key !== "domains") assert.ok(shows(ask(s), ask(base)), `${path} isn't sent to the AI`);
    assert.ok(shows(brief(s), brief(base)), `${path} isn't in the exported brief`);
    assert.notEqual(inputs(s), inputs(base), `${path} doesn't count as a changed answer`);
  });
});

test("PowerPoint shows every section ticked and locked, and keeps the person's own ticks for other formats", async () => {
  const a = await boot();
  const app = a.make(Object.assign({}, first, { screen: "out", allMenu: true, exportSel: ["palette"], exportFormat: "css" }));
  assert.deepEqual(app.vm.exportMenu.sections.filter((x) => x.on).map((x) => x.id), ["palette"]);
  assert.equal(app.vm.exportMenu.locked, false);
  app.vm.exportMenu.formats.find((f) => f.id === "pptx").pick();
  const menu = app.vm.exportMenu;
  assert.ok(menu.locked && menu.sections.every((x) => x.on) && menu.canRun);
  assert.deepEqual(app.state.exportSel, ["palette"], "the ticks are kept");
  // With nothing ticked PowerPoint can still be picked, since it doesn't depend on the ticks.
  app.setState({ exportSel: [], exportFormat: "css" });
  assert.equal(app.vm.exportMenu.formats.find((f) => f.id === "pptx").disabled, false);
});

test("Regenerate never shows the same thing twice in a row, goes through every variant, and says when nothing can change", async () => {
  const a = await boot();
  mock.timers.enable({ apis: ["setTimeout"] }); // The toasts' timers.
  try {
    const J = JSON.stringify, app = a.make(Object.assign({}, first, { screen: "out", banned: [] }));
    const i = app.state.option, base = app.opts()[i];
    const part = { palette: (d) => d.colors.map((c) => c.show), type: (d) => [d.display, d.body], voice: (d) => [d.toneArr, d.headline], word: (d) => [d.wordFont, d.track], refs: (d) => d.imgs.map((x) => x[0]) };
    const variants = { palette: base.palettes.map((p) => p.map((c) => c[1].toUpperCase())), type: base.types, voice: base.voices.map((v) => [v.tone, v.headline]), word: base.words.map((w) => w.slice(0, 2)), refs: [1, 2, 3] };
    for (const m of Object.keys(part)) {
      const n = new Set(variants[m].map((v) => J(v))).size, seen = [J(part[m](app.current()))];
      for (let k = 1; k <= n; k++) {
        app.doRegen([m]);
        const now = J(part[m](app.current()));
        assert.notEqual(now, seen[seen.length - 1], `${m}: press ${k} changes what is shown`);
        if (k < n) assert.ok(!seen.includes(now), `${m}: press ${k} shows a variant not seen yet`);
        seen.push(now);
      }
      assert.match(app.vm.toast, /^New /);
    }

    // Three palettes that differ only in the first color, which is locked: nothing can change.
    const dirs = JSON.parse(JSON.stringify(first.dirs)), P0 = dirs.directions[i].palettes[0];
    dirs.directions[i].palettes = ["#112233", "#445566", "#778899"].map((h) => P0.map((c, k) => (k === 0 ? [c[0], h, c[2], c[3]] : c.slice())));
    const ov = first.ov.slice(); ov[i] = { lock: {}, swLock: [true] };
    const locked = a.make(Object.assign({}, first, { screen: "out", dirs, ov }));
    const before = locked.state.ov[i];
    locked.doRegen(["palette"]);
    assert.equal(locked.vm.toast, "No other palette to show with what you locked.");
    assert.equal(locked.state.ov[i], before, "nothing changed");
    assert.equal(locked.state.undo, null, "no Undo for a change that did not happen");
    // Unlocked, the first color is the one part that can change, through all three.
    locked.setState({ ov: Object.assign([], ov, { [i]: { lock: {} } }) });
    const firsts = [1, 2, 3].map(() => { locked.doRegen(["palette"]); return locked.current().colors[0].show; });
    assert.deepEqual(firsts, ["#445566", "#778899", "#112233"]);
  } finally {
    mock.timers.reset();
  }
});

test("the UI primary warns when a pairing is below WCAG AA, and says which one", async () => {
  const a = await boot();
  const at = (ui) => { const ov = first.ov.slice(); ov[first.option] = { uiFixed: ui }; return a.make(Object.assign({}, first, { screen: "out", ov })).current(); };
  const pale = at("#8A8AFF");
  assert.match(pale.uiWarn, /^White text on this button is \d\.\d\d:1, below the 4\.5:1 that AA needs for text\.$/);
  assert.equal(pale.passLabel, "Fails AA");
  const dark = at("#202020");
  assert.equal(dark.uiWarn, "");
  assert.ok(dark.uiDarkWarn.startsWith(`In dark mode the button is ${dark.uiDarkRatio}:1 against ${dark.darkName}, below the 3:1`));
  assert.equal(dark.darkPassLabel, "Fails AA");
  // A ratio just under a threshold isn't rounded up to it.
  assert.ok(Number(pale.uiRatio) <= a.gen.contrast("#8A8AFF", "#FFFFFF"));
});

// The AI's directions as the server sends them once checked (checkAnswer in server/directions.js).
const aiPalette = (primary, button = primary) => ({
  colors: [
    { role: "Background", name: "Linen", hex: "#F6F3EE", share: 45 }, { role: "Primary", name: "Harbor", hex: primary, share: 20 },
    { role: "Light neutral", name: "Sand", hex: "#E8E4DC", share: 10 }, { role: "Dark neutral", name: "Ink", hex: "#1E2124", share: 20 }, { role: "Highlight", name: "Brass", hex: "#B8892E", share: 5 },
  ],
  button,
});
const aiOptions = ["#1F4E79", "#5B3A8C", "#7A3B1C"].map((primary, k) => ({
  name: `AI option ${k + 1}`, moods: ["calm", "steady", `mood${k}`], searchTerms: ["harbor fog", "linen", "slate"], fit: `Stands out ${k}.`, leftOut: k ? "" : "Left out purple, which the brief avoids.",
  palette: aiPalette(primary), pairing: { heading: k ? "Space Grotesk" : "Fraunces", body: k ? "Work Sans" : "Inter Tight", wordmark: "Syne", words: `refined ${k}` },
}));
const deferred = () => { let resolve, reject; const promise = new Promise((y, n) => { resolve = y; reject = n; }); return { promise, resolve, reject }; };
const flush = async () => { for (let k = 0; k < 5; k++) await Promise.resolve(); };
// Presses Generate and runs the generating screen's steps, with the AI's answer from `post` (none in local mode).
async function generateWith(a, post, dirs = null) {
  const app = a.make(Object.assign({}, first, { screen: "brief", step: 5, dirs }));
  const calls = [];
  if (post) app.postDirections = (body, signal) => { calls.push(body); return post(signal); };
  let tick;
  const realInterval = globalThis.setInterval;
  globalThis.setInterval = (fn) => { tick = fn; return 0; };
  try { app.vm.generate(); } finally { globalThis.setInterval = realInterval; }
  return { app, calls, tick: () => tick() };
}

test("Generate merges the AI's palette, fonts, name and notes into each option, stores them, and a reload shows the same", async () => {
  const a = await boot();
  mock.timers.enable({ apis: ["setTimeout"] }); // The toasts' timers.
  try {
    const answer = deferred();
    const { app, calls, tick } = await generateWith(a, () => answer.promise);
    for (let k = 0; k < 5; k++) tick();
    mock.timers.tick(60000);
    tick();
    assert.equal(app.state.screen, "gen", "waits for the AI, past the old 45 seconds");
    answer.resolve({ options: aiOptions });
    await flush();
    // The rules' own directions, read before the AI's are stored: those pin only the photos they show, which aren't the rules'.
    const rules = a.gen.generateDirections(app.state, (h, t) => app.adjust(h, t));
    tick();
    assert.equal(app.state.screen, "out");
    assert.equal(app.vm.toast, "");
    assert.equal(calls.length, 1);
    assert.ok(calls[0].brief.tone.includes("Sturdy") && calls[0].avoid.some((x) => x.hex === "#5A136A"), "the brief and its avoid list are sent");
    aiOptions.forEach((o, k) => {
      const d = app.optionData(k);
      assert.deepEqual(d.colors.map((c) => [c.role, c.show, c.ratio]), [["Primary", o.palette.colors[1].hex, 20], ["Surface", "#F6F3EE", 45], ["Neutral dark", "#1E2124", 20], ["Neutral light", "#E8E4DC", 10], ["Accent", "#B8892E", 5]]);
      assert.deepEqual([d.name, d.display, d.body, d.wordFont, d.pairing, d.ui], [o.name, o.pairing.heading, o.pairing.body, "Syne", `refined ${k}`, o.palette.button]);
      assert.deepEqual(d.match, o.moods);
      assert.equal(d.layers.find((l) => l.layer === "Positioning").text, o.fit);
      assert.equal(d.layers.some((l) => l.layer === "Avoid"), !!o.leftOut);
      assert.deepEqual(d.primaryReasons, []);
      assert.deepEqual(app.opts()[k].searchTerms, o.searchTerms);
      // The photos come from the AI's search terms; what the rules make apart from color, type and photos stays.
      assert.deepEqual(d.imgs.map((x) => x[0]), ["harbor fog", "linen", "slate", "harbor fog · 2", "linen · 2", "slate · 2"]);
      assert.deepEqual([d.headline, d.recommended], [rules.directions[k].voices[0].headline, rules.directions[k].recommended]);
    });
    assert.equal(app.vm.matchLabel, "Mood");
    mock.timers.tick(30000); // Photo lookups are on hold with the timers, so this is the settle time limit.
    await until(() => app.state.dirs, "the directions to be stored");
    assert.equal(app.state.aiAnswer, null, "the answer now lives in the stored directions");
    const b = await boot();
    const again = b.make(Object.assign({}, sortKeys(JSON.parse(JSON.stringify(app.state))), { screen: "out" }));
    again.postDirections = again.postRegen = () => assert.fail("a reload never asks the AI");
    assert.deepEqual(shown(again), shown(app));
    assert.deepEqual([0, 1, 2].map((k) => again.optionData(k).pairing), [0, 1, 2].map((k) => app.optionData(k).pairing));
  } finally {
    mock.timers.reset();
  }
});

test("Regenerate on an AI palette or pairing asks the AI, keeps locks in place, says it's working, saves the result and keeps Undo", async () => {
  const a = await boot();
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const { app, tick } = await generateWith(a, () => Promise.resolve({ options: aiOptions }));
    await flush();
    for (let k = 0; k < 6; k++) tick();
    app.setState({ option: 1 });
    const i = 1, before = app.current();
    // Lock the primary, then regenerate the palette.
    app.current().colors[0].toggleLock();
    const asks = [];
    let reply = deferred();
    app.postRegen = (body) => { asks.push(body); return reply.promise; };
    app.vm.sec.palette.regen();
    assert.deepEqual([app.vm.sec.palette.busy, app.vm.sec.palette.regenLabel], [true, "Regenerating…"]);
    app.vm.sec.palette.regen(); // A second press while it works sends nothing.
    assert.equal(asks.length, 1);
    const sent = asks[0];
    assert.deepEqual([sent.part, sent.option, sent.name, sent.moods, sent.locked], ["palette", 1, "AI option 2", aiOptions[1].moods, [{ role: "Primary", hex: "#5B3A8C" }]]);
    assert.deepEqual(sent.others.map((o) => [o.name, o.heading, o.colors[0]]), [["AI option 1", "Fraunces", { role: "Primary", hex: "#1F4E79" }], ["AI option 3", "Space Grotesk", { role: "Primary", hex: "#7A3B1C" }]]);
    assert.deepEqual(sent.shown, [before.colors.map((c) => c.show)]);
    assert.ok(sent.brief && sent.avoid, "with the brief");
    // The server's answer: the locked primary as it was, a mid neutral added, so the rows move.
    const fresh = aiPalette("#5B3A8C", "#4A2E73");
    fresh.colors[0].hex = "#EEF1F4";
    fresh.colors.push({ role: "Mid neutral", name: "Pewter", hex: "#8E949A", share: 5 });
    reply.resolve(fresh);
    await flush();
    let d = app.current();
    assert.deepEqual(d.colors.map((c) => [c.role, c.show, c.locked]), [["Primary", "#5B3A8C", true], ["Surface", "#EEF1F4", false], ["Neutral dark", "#1E2124", false], ["Neutral light", "#E8E4DC", false], ["Neutral mid", "#8E949A", false], ["Accent", "#B8892E", false]]);
    assert.equal(d.ui, "#4A2E73", "the AI's button for the new palette");
    assert.equal(app.vm.sec.palette.busy, false);
    assert.equal(app.vm.toast, "New palette within AI option 2.");

    // The next press tells the AI what this option has shown, so it doesn't repeat.
    reply = deferred();
    app.vm.sec.palette.regen();
    assert.deepEqual(asks[1].shown, [before.colors.map((c) => c.show), d.colors.map((c) => c.show)]);
    reply.reject(Object.assign(new Error("Nothing new could be made for the palette. Try again, or change it by hand."), { status: 422 }));
    await flush();
    assert.equal(app.vm.toast, "Nothing new could be made for the palette. Try again, or change it by hand.");
    assert.deepEqual(app.current().colors.map((c) => c.show), d.colors.map((c) => c.show), "nothing changed");

    // Typography, then Undo, then again; the result is saved with the project and a reload shows it.
    reply = deferred();
    app.vm.sec.type.regen();
    assert.equal(asks[2].part, "type");
    reply.resolve({ heading: "Syne", body: "Karla", words: "sharp, open" });
    await flush();
    assert.deepEqual([app.current().display, app.current().body, app.current().pairing], ["Syne", "Karla", "sharp, open"]);
    app.vm.doUndo();
    assert.deepEqual([app.current().display, app.current().body], ["Space Grotesk", "Work Sans"]);
    reply = deferred();
    app.vm.sec.type.regen();
    reply.resolve({ heading: "Syne", body: "Karla", words: "sharp, open" });
    await flush();
    mock.timers.tick(30000);
    await until(() => app.state.dirs, "the directions to be stored");
    const again = (await boot()).make(Object.assign({}, sortKeys(JSON.parse(JSON.stringify(app.state))), { screen: "out" }));
    again.postDirections = again.postRegen = () => assert.fail("a reload never asks the AI");
    assert.deepEqual([again.optionData(i).colors.map((c) => c.show), again.optionData(i).display, again.optionData(i).ui], [d.colors.map((c) => c.show), "Syne", "#4A2E73"]);
  } finally {
    mock.timers.reset();
  }
});

test("when Regenerate can't reach the AI, it says so and changes nothing", async () => {
  const a = await boot();
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const { app, tick } = await generateWith(a, () => Promise.resolve({ options: aiOptions }));
    await flush();
    for (let k = 0; k < 6; k++) tick();
    const i = app.state.option, before = app.current().colors.map((c) => c.show);
    for (const fail of [() => Promise.reject(Object.assign(new Error("The AI service didn't answer."), { status: 502 })), () => new Promise(() => {})]) {
      app.setState({ toast: "", ov: Object.assign([], app.state.ov, { [i]: { lock: {} } }) });
      app.postRegen = fail;
      app.vm.sec.palette.regen();
      await flush();
      if (!app.vm.toast) mock.timers.tick(90000); // The time limit, for the request that never answers.
      assert.deepEqual(app.current().colors.map((c) => c.show), before, "no rules palette in its place");
      assert.equal(app.vm.toast, "The AI isn't answering right now, so nothing changed. Try again in a few minutes.");
      assert.equal(app.vm.sec.palette.busy, false);
    }
  } finally {
    mock.timers.reset();
  }
});

test("an AI answer that lands after a hand edit, or after Generate again, changes nothing", async () => {
  const a = await boot();
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const { app, tick } = await generateWith(a, () => Promise.resolve({ options: aiOptions }));
    await flush();
    for (let k = 0; k < 6; k++) tick();
    let reply = deferred();
    app.postRegen = () => reply.promise;
    app.vm.sec.palette.regen();
    app.current().colors[1].setHex({ target: { value: "#123456" } });
    reply.resolve(aiPalette("#2B6CB0"));
    await flush();
    assert.equal(app.current().colors[1].show, "#123456", "the hand edit stays");
    assert.equal(app.vm.sec.palette.busy, false);

    reply = deferred();
    app.vm.sec.type.regen();
    let again;
    const realInterval = globalThis.setInterval;
    globalThis.setInterval = (fn) => { again = fn; return 0; };
    try { app.vm.generate(); } finally { globalThis.setInterval = realInterval; }
    await flush();
    for (let k = 0; k < 6; k++) again();
    reply.resolve({ heading: "Syne", body: "Karla", words: "sharp, open" });
    await flush();
    assert.equal(app.current().display, aiOptions[app.state.option].pairing.heading, "the new directions keep their own typography");
  } finally {
    mock.timers.reset();
  }
});

test("Regenerate everything changes the page once: it holds what is shown until every part and its fonts and photos are in, with one message and one Undo", async () => {
  const a = await boot();
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const { app, tick } = await generateWith(a, () => Promise.resolve({ options: aiOptions }));
    await flush();
    for (let k = 0; k < 6; k++) tick();
    const shown = () => { const d = app.current(); return JSON.stringify([d.colors.map((c) => c.show), d.display, d.body, d.wordFont, d.track, d.imgs, d.headline]); };
    const before = shown(), replies = { palette: deferred(), type: deferred() }, asks = [];
    const assets = deferred();
    app.regenAssets = () => assets.promise;
    app.postRegen = (body) => { asks.push(body.part); return replies[body.part].promise; };
    app.vm.regenAll();
    assert.deepEqual(asks, ["palette", "type"]);
    assert.deepEqual(["word", "palette", "type", "refs", "voice"].map((m) => app.vm.sec[m].regenLabel), Array(5).fill("Regenerating…"), "every part says it's working");
    assert.equal(app.vm.regenAllBusy, true);
    app.vm.regenAll(); app.vm.sec.word.regen(); // Pressed again while it works: nothing more is sent or changed.
    assert.equal(asks.length, 2);
    assert.equal(shown(), before, "the rules' parts wait for the AI's");
    replies.palette.resolve(aiPalette("#2B6CB0"));
    await flush();
    assert.equal(shown(), before, "one answer of two changes nothing yet");
    replies.type.resolve({ heading: "Syne", body: "Karla", words: "sharp, open" });
    await flush();
    assert.equal(shown(), before, "nor both, until the fonts and photos are in");
    assert.equal(app.vm.regenAllBusy, true);
    assets.resolve();
    await flush();
    const d = app.current();
    assert.deepEqual([d.colors[0].show, d.display, d.body], ["#2B6CB0", "Syne", "Karla"]);
    assert.notEqual(shown(), before);
    assert.equal(app.vm.toast, "New wordmark, palette, typography, imagery, voice within " + d.name + ".");
    assert.deepEqual([app.vm.regenAllBusy, app.vm.sec.word.busy, app.vm.sec.palette.busy], [false, false, false]);
    app.vm.doUndo();
    assert.equal(shown(), before, "one Undo takes all of it back");

    // Fonts or photos that never arrive: the result shows anyway after three seconds.
    app.regenAssets = () => new Promise(() => {});
    app.postRegen = () => Promise.resolve({ heading: "Syne", body: "Karla", words: "sharp, open" });
    app.vm.sec.type.regen();
    await flush();
    assert.equal(shown(), before);
    mock.timers.tick(3000);
    await flush();
    assert.equal(app.current().display, "Syne");

    // "Asking the AI" is said only by the part the AI is asked for: not a locked palette that waits with the rest.
    app.vm.sec.palette.toggleLock();
    const type = deferred(), asked = [];
    app.postRegen = (body) => { asked.push(body.part); return type.promise; };
    app.vm.regenAll();
    assert.deepEqual(asked, ["type"]);
    assert.deepEqual([app.vm.sec.palette.busy, app.vm.sec.palette.asking, app.vm.sec.type.asking], [true, false, true]);
    type.resolve({ heading: "Manrope", body: "Karla", words: "plain" });
    await flush();
    assert.deepEqual([app.vm.sec.palette.asking, app.vm.sec.type.asking], [false, true], "still its part while the fonts load");
    mock.timers.tick(3000);
    await flush();
    assert.deepEqual([app.vm.sec.type.busy, app.vm.sec.type.asking], [false, false]);
  } finally {
    mock.timers.reset();
  }
});

test("when the AI fails for one part of Regenerate everything, the rest still lands and the message says which part stayed", async () => {
  const a = await boot();
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const { app, tick } = await generateWith(a, () => Promise.resolve({ options: aiOptions }));
    await flush();
    for (let k = 0; k < 6; k++) tick();
    const before = app.current(), colors = before.colors.map((c) => c.show);
    app.postRegen = (body) => body.part === "palette" ? Promise.reject(Object.assign(new Error("The AI service didn't answer."), { status: 502 })) : Promise.resolve({ heading: "Syne", body: "Karla", words: "sharp, open" });
    app.vm.regenAll();
    await flush();
    const d = app.current();
    assert.deepEqual(d.colors.map((c) => c.show), colors, "the palette stays as it was");
    assert.deepEqual([d.display, d.body], ["Syne", "Karla"]);
    assert.equal(app.vm.toast, "New wordmark, typography, imagery, voice within " + d.name + ". The AI isn't answering right now, so the palette stayed as it was.");
    assert.equal(app.vm.regenAllBusy, false);
    app.vm.doUndo();
    assert.deepEqual([app.current().display, app.current().wordFont], [before.display, before.wordFont]);
  } finally {
    mock.timers.reset();
  }
});

test("an AI palette with no highlight renders on an option with a gradient, light and dark", async () => {
  const a = await boot();
  const plain = aiOptions.map((o) => Object.assign({}, o, { palette: { colors: o.palette.colors.filter((c) => c.role !== "Highlight"), button: o.palette.button } }));
  const { app, tick } = await generateWith(a, () => Promise.resolve({ options: plain }));
  await flush();
  for (let k = 0; k < 6; k++) tick();
  // As gradientFor gives an option led by the Transformer: a core gradient on a primary hero.
  app.generated().directions.forEach((d) => { d.gradient = "core"; d.look = Object.assign({}, d.look, { hero: "primary" }); });
  for (const darkPrev of [false, true]) {
    app.setState({ darkPrev });
    [0, 1, 2].forEach((k) => assert.equal(app.optionData(k).gradientCss, null));
  }
});

test("when the AI fails, takes too long or hits the day's limit, Generate makes no directions and goes back to Review; local mode uses the rules", async () => {
  const a = await boot();
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const down = "The AI isn't answering right now, so no directions were made. Your answers are saved. Try again in a few minutes.";
    const limit = "You've reached today's limit of 60 AI generations. Try again tomorrow.";
    const fails = [[() => Promise.reject(new Error("The AI service didn't answer.")), down], [() => new Promise(() => {}), down], [() => Promise.reject(Object.assign(new Error(limit), { status: 429 })), limit]];
    for (const [post, toast] of fails) for (const dirs of [null, first.dirs]) {
      const { app, tick } = await generateWith(a, post, dirs);
      for (let k = 0; k < 5; k++) tick();
      await flush();
      mock.timers.tick(90000); // The time limit; a failed request has already ended the wait.
      tick();
      assert.deepEqual([app.state.screen, app.state.step, app.vm.toast], ["brief", 5, toast]);
      assert.equal(app.state.dirs, dirs, "no directions are made, and the ones from before are kept");
      // Back to results only reaches directions stored before, never the rules' ones built while waiting.
      assert.equal(app.vm.canReturn, !!dirs);
      mock.timers.tick(8000);
    }
    const { app, tick } = await generateWith(a, null);
    for (let k = 0; k < 5; k++) tick();
    assert.deepEqual([app.state.screen, app.vm.toast], ["out", ""], "local mode has no AI, so the rules make the directions");
    const rules = a.gen.generateDirections(app.state, (h, t) => app.adjust(h, t));
    assert.deepEqual(app.opts().map((d) => d.palettes), rules.directions.map((d) => d.palettes));
    assert.equal(app.vm.matchLabel, "Matches your brief on");
    assert.equal(app.current().pairing, "");
    // A project saved before the AI (no model data in its stored directions) shows as it did.
    const old = a.make(Object.assign({}, first, { screen: "out" }));
    assert.deepEqual([old.current().pairing, old.vm.matchLabel, old.current().colors.map((c) => c.show)], ["", "Matches your brief on", first.dirs.directions[first.option].palettes[0].map((c) => c[1])]);
  } finally {
    mock.timers.reset();
  }
});

test("a word typed in an add box becomes a chip when focus leaves the box, once, as with Enter and +", async () => {
  const a = await boot();
  const app = a.make({ screen: "brief", step: 4, banned: [], tone: [] });
  const type = (name, value) => app.vm.onField({ target: { name, value } });
  // Leaving the box, then clicking + (React runs the blur, the step's trim and the click from the same render).
  type("bannedIn", "synergy ");
  const vm = app.vm, box = { target: { name: "bannedIn" } };
  vm.addBanned(box);
  vm.trimField(box);
  app.vm.addBanned();
  assert.deepEqual([app.state.banned, app.state.f.bannedIn], [["synergy"], ""]);
  // Enter adds and keeps the box for the next word; a word already there in any case only clears the box.
  type("bannedIn", "Leverage");
  let stopped = false;
  app.vm.bannedKey({ key: "Enter", preventDefault: () => { stopped = true; } });
  type("bannedIn", "SYNERGY");
  app.vm.addBanned();
  assert.deepEqual([app.state.banned, app.state.f.bannedIn, stopped], [["synergy", "Leverage"], "", true]);
  type("toneIn", "Wry");
  app.vm.addTone();
  assert.deepEqual(app.state.tone, ["Wry"]);
  // The boxes on the Voice step add on blur.
  const tone = readFileSync(`${ROOT}src/screens/StepTone.jsx`, "utf8");
  assert.match(tone, /name="bannedIn"[^>]*onBlur=\{vm\.addBanned\}/);
  assert.match(tone, /name="toneIn"[^>]*onBlur=\{vm\.addTone\}/);
});
