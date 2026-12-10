import { Component } from "react";
import Root from "../screens/Root.jsx";
import { ALL_SECTIONS, typeScaleOf } from "./exports.js";
import accounts from "./store.js";
import { ensureFonts, fontsReady } from "./fonts.js";
import { flowVals, newMeeting } from "./flow.js";
import { FORM_ANSWERS, GEN_VERSION, colorName, contrast, generateDirections, hexToHsl, hslToHex, lookWords, modelBrief, modelRole, modelRows, modelTraits, withModel } from "./generate.js";
import { isSearching, markImagesUsed, pinImages, referenceImage, shownImages, splitLabel, subscribe as onImages } from "./referenceImages.js";
import { INDUSTRIES } from "./layers.js";
import { briefCopy } from "./briefCopy.js";
import { imageColorsVersion, readingColors, subscribe as onImageColors } from "./imageColors.js";
import { restrictedHits } from "./language.js";
import { followAddress, projectChanged, projectVals, saveNow, scheduleSave, syncAddress } from "./projects.js";
import { loadMaterials, materialVals } from "./materials.js";
import { GEN_FLOORS } from "./loading.js";
import { editContext, editProposal, honestAAA } from "./edits.js";
import { blank } from "./fill.js";

const SETTLE_MS = 30000;
const AI_MS = 90000;
// The longest a finished Regenerate waits for its new fonts and photos before showing anyway.
const REGEN_WAIT_MS = 3000;
const AI_DOWN = "The AI isn't answering right now, so no directions were made. Your answers are saved. Try again in a few minutes.";
const REGEN_DOWN = "The AI isn't answering right now, so nothing changed. Try again in a few minutes.";
const SCRATCH = ['avoidIn', 'toneIn', 'bannedIn', 'brandAIn'];

// The four answers each Audience user has (Figma "Audience" frame).
const USER_FIELDS = ['who', 'describe', 'problem', 'short'];

export default class BrandApp extends Component {
  constructor(props) {
    super(props);
    this.state = {
      screen: 'splash', step: 1, dirs: null,
      f: this.blankF(), tone: [], looks: {}, lookSl: {}, sl: { warmth: 50, energy: 50, serious: 50, detail: 50 }, slSet: {},
      avoidC: [], keepC: [], avoidT: [], banned: [], brandsA: [], brandsD: [], domains: [], taglines: [], comps: [], users: [],
      refs: [], refTags: {},
      pk: { open: false, mode: 'avoid', h: 280, s: 70, l: 30, text: null },
      genStep: 0, aiAnswer: null, regenBusy: {}, option: 0, edit: null, allMenu: false, toast: '', undo: null, ov: [{}, {}, {}],
      view: 'dir', darkPrev: false, cmode: false, comments: [], draft: null, cid: 0,
      mixPick: { word: 0, palette: 0, type: 0, refs: 0, voice: 0 }, mixBase: null, keep: 40,
      meeting: newMeeting(), handoffFile: 'claude', exportSel: ALL_SECTIONS, exportFormat: 'pdf'
    };
    Object.assign(this.state, { user: accounts.currentUser(), projectId: null, projects: [], saveStatus: 'saved', saveError: '', authError: '', authBusy: false, projectMenu: null, renaming: null, deleting: null });
    // Materials: pasted notes and which answers were suggested from them are saved with the project; the rest is per visit.
    Object.assign(this.state, { material: '', sugg: {}, files: [], uploading: '', fillBusy: false, fillError: '' });
    this._init = JSON.parse(JSON.stringify(this.state));
  }
  // A new screen or step opens at its top, not wherever the last one was scrolled to.
  componentDidUpdate(_, prev) {
    const s = this.state;
    if (s.screen !== prev.screen || s.step !== prev.step || s.view !== prev.view) window.scrollTo(0, 0);
    // Autosave: any change to the open project saves shortly after the last edit.
    if (s.projectId && s.projectId === prev.projectId && projectChanged(prev, s)) scheduleSave(this);
    syncAddress(this, prev);
    if (s.screen === 'start' && (prev.screen !== 'start' || prev.projectId !== s.projectId)) loadMaterials(this);
    this.storeDirs();
  }
  blankF() {
    const keys = ['name', 'legal', 'desc', 'meaning', 'imagery', 'toneIn', 'brandFeel', 'lookNote', 'avoidOther', 'bannedIn', 'brandAIn', 'diffFeel', 'industry', 'industryOther'];
    const o = {}; keys.forEach(k => { o[k] = ''; }); return o;
  }
  sampleState() {
    const f = Object.assign(this.blankF(), {
      imagery: '[Imagery the brand should use]', name: 'Ferra', legal: '[Legal name]', industry: 'other', industryOther: '[Your industry]', desc: '[Company description from your brief: what it does and for whom]', meaning: 'Fe, iron: strength that holds under load.'
    });
    return {
      f, tone: ['Sturdy', 'Industrial', 'Precise'], looks: { 0: 'a', 1: 'b', 2: 'b', 3: 'b' }, sl: { warmth: 35, energy: 45, serious: 70, detail: 50 }, slSet: { detail: true },
      avoidC: ['#5A136A'], avoidT: ['Gradients', 'Neon'], banned: ['[Word to avoid]'],
      brandsA: [{ name: '[Brand you admire]', why: '[Why]' }],
      domains: ['ferra.example'], taglines: ['[Working tagline]'], comps: [{ name: '[Competitor]', url: '' }],
      users: [{ who: '[Who the user is]', describe: '[Describe the user]', problem: '[The problem it solves for them]', short: '[Why existing solutions fall short]' }]
    };
  }
  componentDidMount() {
    // Closing the tab mid-change still saves it.
    this._flush = () => { if (this._save) saveNow(this, { closing: true }); };
    window.addEventListener('beforeunload', this._flush);
    // Back, Forward and pasted links change the address; the app follows it.
    this._follow = () => followAddress(this);
    window.addEventListener('hashchange', this._follow);
    // Reference photos arrive from image search after the first render; redraw when they do.
    this._offImages = onImages(() => this.forceUpdate());
    this._offImageColors = onImageColors(() => this.forceUpdate());
  }
  componentWillUnmount() { if (this._offImages) this._offImages(); if (this._offImageColors) this._offImageColors(); clearInterval(this._g); clearTimeout(this._t); clearTimeout(this._a); clearTimeout(this._st); window.removeEventListener('beforeunload', this._flush); window.removeEventListener('hashchange', this._follow); }

  hexOk(h) { return /^#[0-9a-fA-F]{6}$/.test(h || ''); }
  // Long answers are cut at a word where the screens use them as sample copy.
  short(t, n) { t = (t || '').trim(); return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + '…' : t; }
  rgb(h) { return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); }
  lum(h) { const c = this.rgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
  mix(h, t) { const c = this.rgb(h).map(v => Math.round(v * (1 - t))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase(); }
  minMix(h) { for (let t = 0; t <= 0.9; t += 0.01) { if (contrast(this.mix(h, t), '#FFFFFF') >= 4.5) return Math.round(t * 100); } return 90; }
  hex2hsl(hex) {
    const [r, g, b] = this.rgb(hex).map(v => v / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    let h = 0, s = 0;
    if (mx !== mn) {
      const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60;
    }
    return [Math.round(h), Math.round(s * 100), Math.min(95, Math.max(5, Math.round(l * 100)))];
  }
  pkg(n) { return '@fontsource/' + n.toLowerCase().replace(/ /g, '-'); }

  mixHex(a, b, t) { const x = this.rgb(a), y = this.rgb(b); return '#' + x.map((v, k) => Math.round(v + (y[k] - v) * t).toString(16).padStart(2, '0')).join('').toUpperCase(); }
  tint(h, t) { const c = this.rgb(h).map(v => Math.round(v + (255 - v) * t)); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase(); }
  hueToward(h, target, step) { const d = ((target - h + 540) % 360) - 180; return (h + Math.sign(d) * Math.min(step, Math.abs(d)) + 360) % 360; }
  norm(t) {
    return t.toLowerCase().replace(/too (cold|cool|blue)/g, 'warm').replace(/too (warm|hot|orange|red)/g, 'cool').replace(/too dark/g, 'light').replace(/too (light|pale|washed)/g, 'dark')
      .replace(/too (bright|loud|saturated|much)/g, 'muted').replace(/too (dull|muted|flat|grey|gray)/g, 'bright').replace(/cold/g, 'cool').replace(/lighter/g, 'light').replace(/darker/g, 'dark');
  }
  adjust(hex, t) {
    let [h, s, l] = this.hex2hsl(hex), hit = false;
    if (/warm/.test(t)) { h = this.hueToward(h, 30, 14); s += 8; hit = true; }
    if (/cool|cold|blue/.test(t)) { h = this.hueToward(h, 210, 16); hit = true; }
    if (/light|pale|airy/.test(t)) { l += 10; hit = true; }
    if (/dark|deep|rich|charred/.test(t)) { l -= 10; hit = true; }
    if (/bright|bold|vivid|pop|punch|electric/.test(t)) { s += 15; hit = true; }
    if (/mute|soft|calm|dull|subtle|tone it down/.test(t)) { s -= 15; hit = true; }
    if (!hit) return null;
    return hslToHex([h, Math.max(0, Math.min(100, s)), Math.max(4, Math.min(96, l))]);
  }

  // The three directions come from the brief: each is a blend of one to three archetypes
  // (see generate.js and docs/archetypes.md). Cached until the brief inputs change.
  // Keys are sorted because the server's database reorders them, and this is compared after a reload.
  // Every form answer (FORM_ANSWERS in generate.js), then the uploads generation reads. Text still being
  // typed into an add box (SCRATCH) is not an answer, so it is left out.
  genInputs() {
    const s = this.state, keys = [...new Set(FORM_ANSWERS.map(p => p.split('.')[0]))].concat(['refs', 'refTags', 'keep']);
    return JSON.stringify(keys.map(k => s[k]), (k, v) => SCRATCH.includes(k) ? undefined : v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(x => [x, v[x]])) : v);
  }
  // A project shows the directions stored with it (storeDirs), so photo searches and deploys don't change them.
  generated() {
    const s = this.state, saved = s.dirs && s.dirs.v === GEN_VERSION ? s.dirs : null;
    pinImages(saved && saved.images);
    if (saved) return saved;
    // Photo colors arrive after the first render, so their version is part of the key.
    const inputs = this.genInputs(), key = inputs + imageColorsVersion();
    // The AI's colors and type for these answers (askModel), until they're stored with the rest.
    const ai = s.aiAnswer && s.aiAnswer.in === inputs ? s.aiAnswer.options : null;
    // While the AI answers, and once its options show, the rules' photos are off screen: don't search for them (Unsplash allows 50 an hour).
    const peek = !!(ai || this._aiWait);
    if (this._genKey !== key || this._genAi !== ai || this._genPeek !== peek) {
      this._genKey = key; this._genIn = inputs; this._genAi = ai; this._genPeek = peek;
      const g = generateDirections(s, (hex, t) => this.adjust(hex, t), peek);
      this._gen = ai ? withModel(g, ai) : g;
    }
    return this._gen;
  }
  // Directions computed live are stored with the project once the photo searches and color reads
  // they depend on have landed or failed, along with the searched photos they show.
  // shortcut: a lookup still running after SETTLE_MS on these screens is given up on, and the directions are stored without its colors; Generate again brings them in.
  storeDirs() {
    const s = this.state;
    const reset = () => { clearTimeout(this._st); this._st = null; this._late = false; };
    if (!['out', 'meet', 'handoff'].includes(s.screen) || (s.dirs && s.dirs.v === GEN_VERSION)) return reset();
    if (!this._st) this._st = setTimeout(() => { this._late = true; this.forceUpdate(); }, SETTLE_MS);
    if ((isSearching() || readingColors()) && !this._late) return;
    reset();
    const g = this.generated(), images = shownImages(g.directions.flatMap(d => d.images.concat(d.imgPool).map(x => x[0])));
    this.setState({ aiAnswer: null, dirs: JSON.parse(JSON.stringify({ v: GEN_VERSION, in: this.genInputs(), directions: g.directions, recommended: g.recommended, images })) });
  }
  // Generate on the hosted version: the server's AI picks each option's colors and type while the
  // generating screen shows. Returns what Generate waits on; failed means no directions are shown and Generate goes back to Review.
  askModel() {
    const s = this.state, pid = s.projectId, inputs = this.genInputs(), ask = { failed: false }, ctl = new AbortController();
    // The rules' tone traits for each option go along, for the AI's copy guidance (peek: no photo searches).
    const traits = modelTraits(generateDirections(s, (hex, t) => this.adjust(hex, t), true));
    const sent = this.postDirections(Object.assign(modelBrief(s), { traits }), ctl.signal);
    if (!sent) return ask; // Local mode has no AI, so nothing failed.
    this._aiWait = ask;
    const done = (options, err) => {
      if (this._aiWait !== ask) return;
      this._aiWait = null; clearTimeout(timer);
      if (options && this.state.projectId === pid && this.state.screen === 'gen') this.setState({ aiAnswer: { in: inputs, options } }); else ask.failed = true;
      if (err && err.status === 429) ask.message = err.message; // The day's limit, not an outage.
    };
    const timer = setTimeout(() => { ctl.abort(); done(null); }, AI_MS);
    sent.then(a => done(a.options), err => done(null, err));
    return ask;
  }
  // The requests themselves, apart so tests can stand in for the server. Local mode has no AI.
  postDirections(body, signal) { return accounts.canFill && this.state.projectId ? accounts.directions(this.state.projectId, body, signal) : null; }
  postRegen(body, signal) { return accounts.canFill && this.state.projectId ? accounts.regenerate(this.state.projectId, body, signal) : null; }
  // Regenerate on an AI direction's palette or typography asks the AI for one new one (server/directions.js),
  // told what the other options show and what this one has shown. Any failure is said plainly and changes
  // nothing. The answer is kept in ov, so it's saved and Undo works. It doesn't change the page itself:
  // it leaves its answer with the batch, which lands every part of one Regenerate together (landRegen).
  regenWithModel(i, m, batch) {
    const s = this.state, base = this.opts()[i], d = this.optionData(i), ov = s.ov[i] || {};
    const locked = m === 'palette' ? d.colors.filter(c => c.locked).map(c => ({ role: modelRole(c.role), hex: c.show })) : [];
    if (locked.some(c => !c.role)) return false; // A locked color the AI has no role for: the rules' variants keep it in place.
    const now = m === 'palette' ? d.colors.map(c => c.show) : [d.display, d.body], J = JSON.stringify;
    const seenKey = m === 'palette' ? 'seenPal' : 'seenType', first = m === 'palette' ? base.palettes[0].map(c => c[1]) : base.types[0].slice(0, 2);
    const seen = (ov[seenKey] || [first]).concat([now]).filter((x, k, a) => a.findIndex(y => J(y) === J(x)) === k).slice(-10);
    const others = [0, 1, 2].filter(j => j !== i).map(j => { const x = this.optionData(j); return { name: x.name, colors: x.colors.map(c => ({ role: modelRole(c.role), hex: c.show })), heading: x.display, body: x.body }; });
    // What a hand edit, lock or Generate changes meanwhile; then the answer is out of date when it lands.
    const parts = (o) => m === 'palette' ? [o.hex, o.swLock, o.palV, o.aiPal] : [o.display, o.body, o.typeV, o.aiType, (o.lock || {}).type];
    const was = parts(ov), ctl = new AbortController();
    const sent = this.postRegen(Object.assign(modelBrief(s), { part: m, option: i, name: base.name, moods: base.match, others, shown: seen, locked }), ctl.signal);
    if (!sent) return false;
    batch.waiting++;
    let settled = false, answer, failed;
    // Read when the batch lands: the patch, { fail } with why there is none, or null when the answer
    // is out of date (a hand edit or lock changed this part meanwhile), which is dropped without a word.
    batch.model[m] = () => {
      const prev = this.state.ov[i] || {};
      if (parts(prev).some((x, k) => x !== was[k])) return null;
      if (!answer) return { fail: failed && (failed.status === 422 || failed.status === 429) ? failed.message : '' };
      const r = answer, roles = locked.map(c => c.role);
      let patch;
      if (m === 'palette') {
        const rows = modelRows(r), keep = rows.map(row => roles.includes(modelRole(row[2])));
        patch = { aiPal: { rows, button: r.button }, swLock: keep, hex: rows.map((row, k) => keep[k] ? row[1] : null), names: rows.map((row, k) => keep[k] ? (d.colors.find(c => c.role === row[2]) || {}).name || row[0] : null) };
        if (!prev.uiFixed) patch.uiMix = null;
      } else patch = { aiType: [r.heading, r.body, r.words], display: null, body: null };
      return { patch: Object.assign(patch, { [seenKey]: seen }) };
    };
    const done = (r, err) => {
      if (settled) return;
      settled = true; clearTimeout(timer);
      answer = r; failed = err;
      if (--batch.waiting === 0) this.landRegen(batch);
    };
    const timer = setTimeout(() => { ctl.abort(); done(null); }, AI_MS);
    sent.then(r => done(r), err => done(null, err));
    return true;
  }
  opts() {
    const list = this.generated().directions.slice();
    if (this.state.mixBase) list.push(this.state.mixBase);
    return list;
  }

  followOv() {
    const ov = [{}, {}, {}];
    const base = this.opts();
    ov.forEach((o, i) => {
      const lock = {};
      const clean = base[i].voices.findIndex(v => !restrictedHits(this.state.banned, v).length);
      if (clean > 0) o.voiceV = clean;
      o.lock = lock;
    });
    return ov;
  }

  setOvAt(i, patch) { const ov = this.state.ov.slice(); while (ov.length <= i) ov.push({}); ov[i] = Object.assign({}, ov[i], patch); this.setState({ ov }); }
  setOv(patch) { this.setOvAt(this.state.option, patch); }
  lockOv(mod, what, patch) { const ov = this.state.ov[this.state.option] || {}; this.handEdit(this.state.option, mod, what, Object.assign({}, patch, { lock: Object.assign({}, ov.lock, { [mod]: true }) })); }
  // A hand edit locks its part and offers Undo. Several edits in a row to one part (typing a hex,
  // dragging a slider) undo together, back to before the first.
  handEdit(i, part, what, patch, msg) {
    const u = this.state.undo, prev = u && u.i === i && u.part === part ? u.prev : (this.state.ov[i] || {});
    this.setOvAt(i, patch);
    this.showToast(msg || what + ' changed. Locked because you edited it.', { i, prev, part });
  }
  showToast(msg, undo, ms) {
    clearTimeout(this._t);
    this.setState({ toast: msg, undo: undo || null, allMenu: false });
    this._t = setTimeout(() => this.setState({ toast: '', undo: null }), ms || (undo ? 6000 : 2600));
  }

  // A patch for ov that regenerates one module; null when the module is locked, false when no
  // variant would show anything other than what is shown now.
  regenPatch(i, mod, ov) {
    const base = this.opts()[i], lock = ov.lock || {}, J = JSON.stringify;
    // The next variant after `from` that shows something new: not what is shown now, and not the
    // same as an earlier variant, so repeated presses go through every different result once.
    const step = (list, from, res, now, ok = () => true) => {
      const L = list.length, key = (v) => J(res(v)), first = new Map();
      for (let v = 0; v < L; v++) if (ok(v) && !first.has(key(v))) first.set(key(v), v);
      for (let t = 1; t <= L; t++) { const v = (from + t) % L; if (first.get(key(v)) === v && key(v) !== J(now)) return v; }
      return false;
    };
    if (mod === 'palette') {
      const sw = ov.swLock || [], L = base.palettes.length, pv = (ov.palV || 0) % L, curPal = ov.aiPal ? ov.aiPal.rows : base.palettes[pv], idx = curPal.map((_, k) => k);
      if (idx.every(k => sw[k])) return null;
      const hex = idx.map(k => sw[k] ? ((ov.hex && ov.hex[k] != null) ? ov.hex[k] : curPal[k][1]) : null);
      const names = idx.map(k => sw[k] ? ((ov.names && ov.names[k]) || curPal[k][0]) : null);
      // Skip variants too short to hold every locked color, so a regenerate never drops one.
      const need = idx.reduce((n, k) => sw[k] ? k + 1 : n, 0);
      const nv = step(base.palettes, pv, (v) => base.palettes[v].map((c, k) => (hex[k] != null ? hex[k] : c[1]).toUpperCase()),
        curPal.map((c, k) => ((ov.hex && ov.hex[k] != null) ? ov.hex[k] : c[1]).toUpperCase()), (v) => base.palettes[v].length >= need);
      if (nv === false) return false;
      const p = { palV: nv, hex, names, aiPal: null };
      if (!ov.uiFixed) p.uiMix = null;
      return p;
    }
    if (mod === 'word') {
      if (lock.word) return null;
      const from = (ov.wordV || 0) % base.words.length, wv = base.words[from];
      const v = step(base.words, from, (k) => base.words[k].slice(0, 2), [ov.wordFont || wv[0], ov.track != null ? ov.track : wv[1]]);
      return v === false ? false : { wordV: v, wordFont: null, track: null };
    }
    if (mod === 'type') {
      if (lock.type) return null;
      const from = (ov.typeV || 0) % base.types.length, tv = ov.aiType || base.types[from];
      const v = step(base.types, from, (k) => base.types[k].slice(0, 2), [ov.display || tv[0], ov.body || tv[1]]);
      return v === false ? false : { typeV: v, display: null, body: null, aiType: null };
    }
    if (mod === 'voice') {
      if (lock.voice) return null;
      const V = base.voices, from = (ov.voiceV || 0) % V.length, vv = V[from];
      const clean = (k) => !restrictedHits(this.state.banned, V[k]).length, anyClean = V.some((_, k) => clean(k));
      const v = step(V, from, (k) => V[k], Object.assign({}, vv, { tone: ov.tone || vv.tone, headline: ov.headline || vv.headline }), (k) => !anyClean || clean(k));
      return v === false ? false : { voiceV: v, tone: null, headline: null };
    }
    if (mod === 'refs') {
      const imgs = (ov.images || base.images.map(x => [x[0], x[1], false])).map(x => x.slice());
      if (imgs.every(x => x[2])) return null;
      let n = ov.imgN || 0; const pool = base.imgPool.concat(base.images);
      imgs.forEach((im, k) => {
        if (im[2]) return;
        let p = pool[n % pool.length], guard = 0;
        while (imgs.some(x => x[0] === p[0]) && guard < pool.length) { n++; p = pool[n % pool.length]; guard++; }
        imgs[k] = [p[0], p[1], false]; n++;
      });
      // The pool steps on with imgN, so this is the same only when no unused photo is left.
      if (J(imgs.map(x => x[0])) === J((ov.images || base.images).map(x => x[0]))) return false;
      return { images: imgs, imgN: n };
    }
    return null;
  }
  // One Regenerate changes the page once. Its parts come at different speeds (the rules answer at
  // once, the AI in seconds, each on its own; then new fonts and photos download), and applying each
  // as it came made the page shift up to five times. So the click starts a batch: what is on screen
  // stays, the buttons say they're working, and landRegen swaps everything in together.
  doRegen(mods) {
    const s = this.state, i = s.option, busy = s.regenBusy || {};
    mods = mods.filter(m => !busy[i + ':' + m]);
    if (!mods.length) return;
    const batch = { i, pid: s.projectId, gen: this._gens, mods, model: {}, waiting: 0 };
    // An AI direction's palette and typography go to the AI; locked ones, and everything else, to the rules.
    mods.forEach(m => i < 3 && this.opts()[i].searchTerms && (m === 'palette' || m === 'type') && this.regenPatch(i, m, s.ov[i] || {}) !== null && this.regenWithModel(i, m, batch));
    if (batch.waiting) this.markRegen(batch, true);
    else this.landRegen(batch);
  }
  markRegen(batch, on) {
    this.setState(st => {
      const busy = Object.assign({}, st.regenBusy);
      // 'ai' for a part the AI is asked for: only that part says it's asking the AI.
      batch.mods.forEach(m => { if (on) busy[batch.i + ':' + m] = batch.model[m] ? 'ai' : true; else delete busy[batch.i + ':' + m]; });
      return { regenBusy: busy };
    });
  }
  // Counts each section's regenerated results, so the results screen can play their arrival.
  bumpFresh(m) { this._regens = Object.assign({}, this._regens, { [m]: ((this._regens || {})[m] || 0) + 1 }); }
  // Every answer is in: work out the whole new result, wait for the fonts and photos it needs, then
  // show it in one change, with one message and one Undo.
  landRegen(batch) {
    const s = this.state, i = batch.i;
    if (s.projectId !== batch.pid) return; // Another project by now; its state started fresh.
    if (this._gens !== batch.gen) return this.markRegen(batch, false); // Generate ran again meanwhile.
    const prev = s.ov[i] || {};
    let ov = Object.assign({}, prev), stale = false; const done = [], kept = [], same = [], failed = [], fresh = [], said = [];
    const NM = { word: 'wordmark', palette: 'palette', type: 'typography', refs: 'imagery', voice: 'voice' };
    batch.mods.forEach(m => {
      const a = batch.model[m] ? batch.model[m]() : { patch: this.regenPatch(i, m, ov) };
      if (!a) stale = true;
      else if ('fail' in a) (a.fail ? said : failed).push(a.fail || NM[m]);
      else if (a.patch) { ov = Object.assign({}, ov, a.patch); done.push(NM[m]); fresh.push(m); }
      else (a.patch === false ? same : kept).push(NM[m]);
    });
    const part = (same.includes('palette') && (prev.swLock || []).some(Boolean)) || (same.includes('imagery') && (prev.images || []).some(x => x[2]));
    const name = this.opts()[i].name, none = same.length ? ' No other ' + same.join(' or ') + ' to show' + (part ? ' with what you locked.' : '.') : '';
    if (!done.length) {
      this.markRegen(batch, false);
      const why = said[0] || (failed.length ? REGEN_DOWN : same.length ? none.slice(1) : stale ? '' : 'Everything is locked. Unlock a section to regenerate it.');
      if (why) this.showToast(why);
      return;
    }
    // The AI's part of a Regenerate that changed the rest: say which part stayed, not that nothing changed.
    const down = failed.length ? " The AI isn't answering right now, so the " + failed.join(' and ') + ' stayed as ' + (failed.length > 1 ? 'they were.' : 'it was.') : '';
    const all = s.ov.slice(); while (all.length <= i) all.push({}); all[i] = ov;
    const show = () => {
      // Changed by hand while the fonts and photos loaded: work it out again from what is there now.
      if (this.state.projectId !== batch.pid) return;
      if (this._gens !== batch.gen) return this.markRegen(batch, false);
      if (this.state.ov[i] !== s.ov[i]) return this.landRegen(Object.assign(batch, { waited: true }));
      fresh.forEach(m => this.bumpFresh(m));
      this.setState({ ov: all });
      this.markRegen(batch, false);
      this.showToast('New ' + done.join(', ') + ' within ' + name + '.' + (kept.length ? ' Kept locked: ' + kept.join(', ') + '.' : '') + none + down + (said.length ? ' ' + said.join(' ') : ''), { i, prev });
    };
    const wait = batch.waited ? null : this.regenAssets(i, all);
    if (!wait) return show();
    this.markRegen(batch, true);
    Promise.race([wait, new Promise(r => setTimeout(r, REGEN_WAIT_MS))]).then(show, show);
  }
  // What option i would need on screen with `ov` that isn't loaded yet: a promise for its brand fonts
  // and photos, or null when there's nothing to wait for (so the swap happens at once).
  regenAssets(i, ov) {
    if (typeof document === 'undefined' || typeof Image === 'undefined') return null;
    // optionData only reads this.state, so it can describe a state that isn't the app's yet.
    const d = this.optionData.call(Object.assign(Object.create(this), { state: Object.assign({}, this.state, { ov }) }), i);
    const waits = [fontsReady([d.wordFont, d.display, d.body])].concat(d.imgs.map(im => {
      const photo = referenceImage(im[0]);
      if (!photo) return null;
      const img = new Image();
      img.src = photo.src;
      return img.complete ? null : new Promise(r => { img.onload = img.onerror = r; });
    })).filter(Boolean);
    return waits.length ? Promise.all(waits) : null;
  }

  // light: Compare shows the options as they are; the dark preview covers only the direction view.
  optionData(i, light) {
    const s = this.state, O = this.opts(), base = O[i], ov = s.ov[i] || {}, lock = ov.lock || {}, dk = !!s.darkPrev && !light;
    const SHUT = 'M8 11V7a4 4 0 0 1 8 0v4', OPEN = 'M8 11V7a4 4 0 0 1 7.6-1.6';
    const lk = (on, what) => ({ locked: !!on, shackle: on ? SHUT : OPEN, lockAria: (on ? 'Unlock ' : 'Lock ') + what });
    const pv = (ov.palV || 0) % base.palettes.length, pal = ov.aiPal ? ov.aiPal.rows : base.palettes[pv], swLock = ov.swLock || [];
    const hexes = pal.map((c, k) => (ov.hex && ov.hex[k] != null) ? ov.hex[k] : c[1]);
    const shown = pal.map((c, k) => this.hexOk(hexes[k]) ? hexes[k].toUpperCase() : c[1]);
    const names = pal.map((c, k) => (ov.names && ov.names[k]) || c[0]);
    const pin = (sec, target, label) => () => this.startComment(sec, target, label);
    const colors = pal.map((c, k) => Object.assign({
      name: names[k], role: c[2], ratio: c[3], text: hexes[k], show: shown[k],
      label: this.lum(shown[k]) > 0.35 ? 'var(--color-ink)' : '#FFFFFF', aria: names[k] + ' hex value',
      pinC: pin('palette', k, names[k]), pinAria: 'Add ' + names[k] + ' to the AI edit', picked: this.isPicked('palette', k),
      // A typed color gets a name that fits it; a half-typed one keeps the last name.
      setHex: (e) => { const v = e.target.value, h = hexes.slice(), nm = names.slice(), l = swLock.slice(); h[k] = v; l[k] = true; if (this.hexOk(v)) nm[k] = colorName(hexToHsl(v)); this.handEdit(i, 'palette' + k, c[2] + ' color', { hex: h, names: nm, swLock: l }); },
      toggleLock: () => { const l = swLock.slice(); l[k] = !l[k]; const h = hexes.slice(); const nm = names.slice(); this.setOvAt(i, { swLock: l, hex: h, names: nm }); },
      // Accents and the mid neutral can go; the screens find the other four by role and position. Its share goes to the Surface.
      // Kept as the option's own rows (as an AI palette is), so hex, names and locks keep matching positions; Regenerate replaces it.
      remove: /^(Accent|Neutral mid)/.test(c[2]) ? () => {
        const keep = (_, j) => j !== k, rows = pal.filter(keep).map(r => r[2] === 'Surface' ? [r[0], r[1], r[2], (r[3] || 0) + (c[3] || 0)] : r);
        const patch = { aiPal: { rows, button: (ov.aiPal ? ov.aiPal.button : base.buttons && base.buttons[pv]) || null }, hex: hexes.filter(keep), names: names.filter(keep), swLock: pal.map((_, j) => !!swLock[j]).filter(keep) };
        if (!ov.uiFixed) patch.uiMix = null;
        this.handEdit(i, 'remove ' + c[1], names[k], patch, names[k] + ' removed. Its share went to ' + names[at('Surface')] + '.');
      } : null
    }, lk(swLock[k], names[k])));
    const at = (role) => base.palettes[0].findIndex(c => c[2] === role);
    const primaryO = shown[at('Primary')], surfaceO = shown[at('Surface')], lightO = shown[at('Neutral light')], primaryR = contrast(primaryO, '#FFFFFF');
    const darkIdx = shown.reduce((m, h, k) => this.lum(h) < this.lum(shown[m]) ? k : m, 0), darkO = shown[darkIdx];
    // UI primary is tuned from the first accent, unless it would have to be darkened so far it
    // loses its color (yellows go olive). Then the accent that holds up best is used, or the primary
    // if none can.
    const accentIdxs = pal.map((c, k) => k).filter(k => /^Accent/.test(pal[k][2]));
    let uiIdx = pal[base.accentIdx] ? base.accentIdx : at('Primary'); // Its accent was removed: as a palette with none.
    if (this.minMix(shown[uiIdx]) > 30) {
      const bestAccent = accentIdxs.reduce((best, k) => this.minMix(shown[k]) < this.minMix(shown[best]) ? k : best, uiIdx);
      uiIdx = this.minMix(shown[bestAccent]) <= 45 ? bestAccent : at('Primary');
    }
    const accent = shown[uiIdx], accentName = names[uiIdx];
    const uiMix = ov.uiMix != null ? ov.uiMix : this.minMix(accent);
    // The AI's button color for this palette, while the palette shows as the AI gave it.
    const aiUi = shown.every((h, k) => h === pal[k][1].toUpperCase()) && (ov.aiPal ? ov.aiPal.button : base.buttons && base.buttons[pv]);
    const ui = ov.uiFixed || aiUi || this.mix(accent, uiMix / 100), uiR = contrast(ui, '#FFFFFF'), uiDR = contrast(ui, darkO);
    // Rounded down, so a ratio just under a threshold never shows as reaching it.
    const two = (r) => (Math.floor(r * 100) / 100).toFixed(2);
    const T = dk
      ? { light: darkO, surface: this.tint(darkO, 0.1), primary: surfaceO, ink: lightO, deep: this.mix(darkO, 0.35), card: this.tint(darkO, 0.14), onDeep: surfaceO, onPrimary: darkO }
      : { light: lightO, surface: surfaceO, primary: primaryO, ink: darkO, deep: darkO, card: '#FFFFFF', onDeep: surfaceO, onPrimary: '#FFFFFF' };
    const wv = base.words[(ov.wordV || 0) % base.words.length], tv = ov.aiType || base.types[(ov.typeV || 0) % base.types.length], vv = base.voices[(ov.voiceV || 0) % base.voices.length];
    const wordFont = ov.wordFont || wv[0], track = ov.track != null ? ov.track : wv[1];
    const display = ov.display || tv[0], body = ov.body || tv[1], pairing = ov.display || ov.body ? '' : tv[2] || '';
    ensureFonts([wordFont, display, body]);
    const toneArr = ov.tone || vv.tone, headline = ov.headline || vv.headline;
    const tone = toneArr.map((t, k) => ({
      yes: t[0], no: t[1], how: t[2] || '', editing: s.edit === 'voice' && s.option === i,
      setYes: (e) => { const tt = toneArr.map(x => x.slice()); tt[k][0] = e.target.value; tt[k].length = 2; this.handEdit(i, 'voice', 'Copy identity', { tone: tt, lock: Object.assign({}, lock, { voice: true }) }); },
      setNo: (e) => { const tt = toneArr.map(x => x.slice()); tt[k][1] = e.target.value; tt[k].length = 2; this.handEdit(i, 'voice', 'Copy identity', { tone: tt, lock: Object.assign({}, lock, { voice: true }) }); }
    }));
    const imgs = ov.images || base.images.map(x => [x[0], x[1], false]);
    const imageCards = imgs.map((im, k) => ({
      label: im[0], name: splitLabel(im[0])[0], source: im[1], locked: !!im[2], pinBd: im[2] ? 'var(--color-action)' : 'var(--color-grey-1)',
      pinC: pin('refs', k, splitLabel(im[0])[0]), pinAria: 'Add ' + splitLabel(im[0])[0] + ' to the AI edit', picked: this.isPicked('refs', k),
      swap: () => {
        const pool = base.imgPool.concat(base.images); let n = ov.imgN || 0, p = pool[n % pool.length], g = 0;
        while (imgs.some(x => x[0] === p[0]) && g < pool.length) { n++; p = pool[n % pool.length]; g++; }
        const nn = imgs.map(x => x.slice()); nn[k] = [p[0], p[1], true]; this.setOvAt(i, { images: nn, imgN: n + 1 });
      },
      // Locking a photo is picking it, which Unsplash counts as a use.
      pin: () => { const nn = imgs.map(x => x.slice()); nn[k][2] = !nn[k][2]; if (nn[k][2]) markImagesUsed([im[0]]); this.setOvAt(i, { images: nn }); }
    }));
    const lightName = names[at('Neutral light')], surfName = names[at('Surface')];
    // Gradients run from the hero color to the accent. The far end is nudged until the hero's
    // text still passes AA on it, so a gradient never costs readability.
    const look = base.look || null, heroKey = (look && look.hero) || 'primary';
    let gradientCss = null;
    if (base.gradient && base.gradient !== 'none') {
      const bg = { primary: T.primary, deep: T.deep, light: T.light }[heroKey], fg = { primary: T.onPrimary, deep: T.onDeep, light: T.ink }[heroKey];
      // Try the accents, then the primary, and take the first that passes with a small nudge.
      // Forcing a color far from its own lightness (yellow darkened for light text) turns to mud.
      const accents = colors.filter(c => /^Accent/.test(c.role)).map(c => c.show);
      const candidates = (base.gradient === 'core' ? accents : accents.map(x => this.mixHex(bg, x, 0.35))).concat([T.primary]).filter(x => x.toUpperCase() !== bg.toUpperCase());
      const step = this.lum(fg) > 0.5 ? -1 : 1;
      const fit = (hex) => { let e = hexToHsl(hex), n = 0; while (n < 60 && contrast(hslToHex(e), fg) < 4.5) { e = [e[0], e[1], Math.max(0, Math.min(100, e[2] + step))]; n++; } return { e, n }; };
      const tries = candidates.map(fit);
      // An AI palette may have no highlight, so nothing but the hero color itself: then no gradient.
      if (tries.length) gradientCss = 'linear-gradient(120deg, ' + bg + ' 0%, ' + hslToHex((tries.find(t => t.n <= 12) || tries[tries.length - 1]).e) + ' 100%)';
    }
    const linkColor = !dk ? ui : (contrast(accent, T.light) >= 4.5 ? accent : this.tint(ui, 0.45));
    // Most primaryReasons explain how the generated primary was reached, so they go once it's edited by hand.
    // The audience row is about contrast, which honestAAA restates for the new color.
    const honest = (rows) => (rows || []).map(r => Object.assign({}, r, { text: honestAAA(r.text, primaryR) }));
    return Object.assign({
      i, label: i === 3 ? 'Your mix' : 'Option ' + (i + 1), name: base.name, title: i === 3 ? 'Your mix' : 'Option ' + (i + 1) + ': ' + base.name, recommended: !!base.recommended, fit: base.fit || '', mix: base.mix || [], layers: honest(base.layers), primaryReasons: honest(base.primaryReasons).filter(r => r.layer === 'Audience' || primaryO === pal[at('Primary')][1].toUpperCase()), dial: base.dial, look, gradient: base.gradient || 'none', gradientCss, wordFont, track, trackPx: track + 'px', display, body, pairing,
      displayPkg: this.pkg(display), bodyPkg: this.pkg(body), colors, palNames: names.join(', '),
      darkName: names[darkIdx], darkO, accent, accentName,
      accentText: contrast(accent, T.deep) >= 4.5 ? accent : (dk ? lightO : '#FFFFFF'),
      onAccent: contrast(darkO, accent) >= contrast('#FFFFFF', accent) ? darkO : '#FFFFFF',
      ui, uiMix, uiHover: this.mix(ui, 0.15), uiRatio: two(uiR), uiDarkRatio: two(uiDR), linkColor,
      passLabel: uiR >= 4.5 ? 'Passes AA' : 'Fails AA',
      darkPassLabel: uiDR >= 3 ? 'Passes AA' : 'Fails AA',
      // WCAG AA: 4.5:1 for the button's white text, 3:1 for the button's edge against the page.
      uiWarn: uiR < 4.5 ? 'White text on this button is ' + two(uiR) + ':1, below the 4.5:1 that AA needs for text.' : '',
      uiDarkWarn: uiDR < 3 ? 'In dark mode the button is ' + two(uiDR) + ':1 against ' + names[darkIdx] + ', below the 3:1 that AA needs for a button edge.' : '',
      darkRoles: [{ role: 'Background', name: names[darkIdx] }, { role: 'Text', name: lightName }, { role: 'Wordmark and headings', name: surfName }, { role: 'Buttons', name: 'UI primary' }],
      tone, toneArr, headline, setHeadline: (e) => this.handEdit(i, 'voice', 'Copy identity', { headline: e.target.value, lock: Object.assign({}, lock, { voice: true }) }), micro: vv.micro, hits: restrictedHits(s.banned, { tone: toneArr, headline, micro: vv.micro }), reason: base.reason, match: base.match, tradeoff: base.tradeoff,
      imgs, imageCards, img0: imgs[0][0], img1: imgs[1][0], img2: imgs[2][0], img3: imgs[3][0], word: (this.state.f.name || 'Name').toUpperCase(),
      locks: { word: !!lock.word, palette: pal.every((_, k) => swLock[k]), ui: !!ov.uiFixed, type: !!lock.type, voice: !!lock.voice, refs: imgs.every(x => x[2]) },
      lk
    }, T);
  }
  current() { return this.optionData(this.state.option); }


  startComment(sec, target, label) {
    const d = this.state.draft || { items: [], text: '' }, items0 = d.items || [];
    const has = items0.some(x => x.sec === sec && x.target === target);
    const items = has ? items0.filter(x => !(x.sec === sec && x.target === target)) : items0.concat([{ sec, target, label }]);
    this.setState({ draft: Object.assign({}, d, { items }), cmode: true, edit: null });
  }
  isPicked(sec, target) { const d = this.state.draft; return !!(d && d.items && d.items.some(x => x.sec === sec && x.target === target)); }
  updComment(id, patch) { this.setState({ comments: this.state.comments.map(c => c.id === id ? Object.assign({}, c, patch) : c) }); }
  // On the hosted version the server's AI proposes the change. `npm run dev` has no server, so
  // there it falls back to the keyword rules in propose().
  // this._asking maps the requests in flight ("project:comment") to their AbortController. A comment
  // saved as 'thinking' with no request behind it (the page was closed mid-answer) can then be retried
  // instead of sticking.
  applyAI(id) {
    const c = this.state.comments.find(x => x.id === id); if (!c) return;
    const pid = this.state.projectId, key = pid + ':' + id, asking = this._asking || (this._asking = new Map()), ctl = new AbortController();
    // An answer to a cancelled or retried request, or one that arrives after another project was opened, is dropped.
    const done = (patch) => { if (asking.get(key) !== ctl) return; asking.delete(key); if (this.state.projectId === pid) this.updComment(id, patch); };
    asking.set(key, ctl);
    this.updComment(id, { status: 'thinking', error: null, started: Date.now() });
    if (!accounts.canFill) { this._a = setTimeout(() => { const cc = this.state.comments.find(x => x.id === id); done(cc ? { status: 'proposed', prop: this.propose(cc) } : {}); }, 1100); return; }
    const i = c.opt, about = { c, d: this.optionData(i), base: this.opts()[i], ov: this.state.ov[i] || {} };
    accounts.editPiece(pid, editContext(Object.assign({ f: this.state.f, tone: this.state.tone, banned: this.state.banned }, about)), ctl.signal)
      .then(change => {
        const prop = editProposal(Object.assign({ change, ratio: contrast }, about));
        ensureFonts([prop.aFont].concat(prop.aType || []));
        done({ status: 'proposed', prop });
      })
      .catch(err => done({ status: 'open', error: err.message }));
  }
  accept(id) {
    const c = this.state.comments.find(x => x.id === id); if (!c || !c.prop) return;
    const prev = this.state.ov[c.opt] || {};
    this.setOvAt(c.opt, c.prop.patch);
    this.updComment(id, { status: 'applied' });
    this.showToast('AI edit ' + c.num + ' applied and locked.', { i: c.opt, prev, cid: id });
  }
  // Stops waiting. The server still counts the request: the AI call may already have run.
  cancelAI(id) {
    const key = this.state.projectId + ':' + id, ctl = this._asking && this._asking.get(key);
    if (this._asking) this._asking.delete(key);
    if (ctl) ctl.abort();
    this.updComment(id, { status: 'open', error: 'Cancelled.' });
  }
  propose(c) {
    const i = c.opt, base = this.opts()[i], ov = this.state.ov[i] || {}, lock = ov.lock || {}, d = this.optionData(i), t = this.norm(c.text), n = c.tries || 0;
    const words = (t.match(/warm|cool|light|dark|bright|bold|mute|soft|deep|vivid|calm/g) || []).map(w => w === 'mute' ? 'muted' : w).filter((x, k, a) => a.indexOf(x) === k);
    if (c.sec === 'palette' || c.sec === 'preview') {
      const before = d.colors.map(x => x.show), after = before.slice(), swLock = (ov.swLock || []).slice();
      const one = typeof c.target === 'number' && c.target < before.length; // A color removed since the comment was made: the whole palette.
      const targets = one ? [c.target] : before.map((_, k) => k).filter(k => !swLock[k]);
      const nextPal = base.palettes[((ov.palV || 0) + 1 + n) % base.palettes.length];
      targets.forEach(k => { after[k] = this.adjust(before[k], t) || (nextPal[k] ? nextPal[k][1] : before[k]); swLock[k] = true; });
      const what = one ? d.colors[c.target].name : (targets.length === before.length ? 'the whole palette' : 'the unlocked colors');
      const how = words.length ? 'shifted ' + what + ' to read ' + words.join(' and ') + '.' : 'swapped ' + what + ' for the next shade that stays within ' + base.name + '.';
      return { kind: 'colors', summary: 'You asked: "' + c.text + '". I ' + how + ' Changed colors will be locked.', before, after,
        patch: { hex: after, names: d.colors.map(x => x.name), swLock } };
    }
    if (c.sec === 'ui') {
      const step = /light|bright|soft/.test(t) ? -10 : 10, m = Math.max(0, Math.min(80, d.uiMix + step * (n + 1))), hex = this.mix(d.accent, m / 100);
      return { kind: 'colors', summary: (step > 0 ? 'Darkened' : 'Lightened') + ' the UI primary. White text contrast goes from ' + d.uiRatio + ':1 to ' + contrast(hex, '#FFFFFF').toFixed(2) + ':1.',
        before: [d.ui], after: [hex], patch: { uiMix: m, uiFixed: hex } };
    }
    if (c.sec === 'word') {
      let font = d.wordFont, tr = d.track, why;
      if (/spac|wide|loose|air/.test(t)) { tr = d.track + 3; why = 'Opened the letter spacing from ' + d.track + 'px to ' + tr + 'px.'; }
      else if (/tight|close|narrow/.test(t)) { tr = Math.max(0, d.track - 2); why = 'Tightened the letter spacing from ' + d.track + 'px to ' + tr + 'px.'; }
      else { const w = base.words[((ov.wordV || 0) + 1 + n) % base.words.length]; font = w[0]; tr = w[1]; why = 'Tried ' + font + ', another wordmark face that fits ' + base.name + '.'; }
      return { kind: 'word', summary: why, bFont: d.wordFont, bTrack: d.trackPx, aFont: font, aTrack: tr + 'px',
        patch: { wordFont: font, track: tr, lock: Object.assign({}, lock, { word: true }) } };
    }
    if (c.sec === 'type') {
      if (c.target === 'body' || /read|body|small|legib/.test(t)) {
        const opts = ['Barlow', 'IBM Plex Sans', 'Work Sans'].filter(x => x !== d.body), nb = opts[n % opts.length];
        return { kind: 'type', summary: 'Swapped the body face for one with more open letterforms at small sizes.', bType: [d.display, d.body], aType: [d.display, nb], sample: [d.headline, d.micro],
          patch: { body: nb, lock: Object.assign({}, lock, { type: true }) } };
      }
      const tp = base.types[((ov.typeV || 0) + 1 + n) % base.types.length];
      return { kind: 'type', summary: 'Tried the next type pairing within ' + base.name + '.', bType: [d.display, d.body], aType: [tp[0], tp[1]], sample: [d.headline, d.micro],
        patch: { display: tp[0], body: tp[1], lock: Object.assign({}, lock, { type: true }) } };
    }
    if (c.sec === 'refs') {
      const imgs = d.imgs.map(x => x.slice()), pool = base.imgPool.concat(base.images); let k2 = ov.imgN || 0;
      const targets = typeof c.target === 'number' ? [c.target] : imgs.map((x, k) => k).filter(k => !imgs[k][2]);
      const bl = targets.map(k => imgs[k][0]);
      targets.forEach(k => { let p = pool[k2 % pool.length], g = 0; while (imgs.some(x => x[0] === p[0]) && g < pool.length) { k2++; p = pool[k2 % pool.length]; g++; } imgs[k] = [p[0], p[1], true]; k2++; });
      return { kind: 'images', summary: 'Replaced ' + bl.length + (bl.length === 1 ? ' image' : ' images') + ' with searches closer to your note.', swaps: targets.map((k, x) => [bl[x], imgs[k][0]]),
        patch: { images: imgs, imgN: k2 } };
    }
    if (c.sec === 'voice') {
      if (/short|punch|fewer/.test(t) && d.headline.split(' ').length > 3) {
        const h = d.headline.replace(/[.]$/, '').split(' ').slice(0, 3).join(' ') + '.';
        return { kind: 'text', summary: 'Cut the headline to its first three words.', bText: d.headline, aText: h, patch: { headline: h, lock: Object.assign({}, lock, { voice: true }) } };
      }
      const v = base.voices[((ov.voiceV || 0) + 1 + n) % base.voices.length];
      return { kind: 'text', summary: 'Rewrote the tone and headline, keeping the voice of ' + base.name + '.', bText: d.toneArr.map(x => x[0]).join(', ') + ' · ' + d.headline, aText: v.tone.map(x => x[0]).join(', ') + ' · ' + v.headline,
        patch: { tone: v.tone, headline: v.headline, lock: Object.assign({}, lock, { voice: true }) } };
    }
    return { kind: 'text', summary: 'No change suggested.', bText: '', aText: '', patch: {} };
  }
  // Each part of a direction as the mix copies it, so the mix can tell when its source option has changed since.
  mixParts(d) { return { word: [d.wordFont, d.track], palette: d.colors.map(c => c.show), type: [d.display, d.body], refs: d.imgs.map(x => x[0]), voice: [d.toneArr, d.headline] }; }
  // The parts of the mix whose option differs now from when the mix was made. dd: optionData of options 1 to 3.
  mixStale(dd) {
    const from = this.state.mixBase && this.state.mixBase.from; if (!from) return [];
    return Object.keys(from.parts).filter(k => JSON.stringify(this.mixParts(dd[from.picks[k]])[k]) !== JSON.stringify(from.parts[k]));
  }
  // mp: which option each part comes from; "Update your mix" on the mix passes the picks it was made with.
  createMix(mp) {
    const s = this.state, O = this.opts(), had = !!s.mixBase;
    mp = mp || s.mixPick;
    const dd = [0, 1, 2].map(k => this.optionData(k));
    const uniq = (a) => a.filter((x, k) => a.findIndex(y => JSON.stringify(y) === JSON.stringify(x)) === k);
    const pd = dd[mp.palette], wd = dd[mp.word], td = dd[mp.type], vd = dd[mp.voice], rd = dd[mp.refs];
    const palNow = pd.colors.map((c) => [c.name, c.show, c.role, c.ratio]);
    const L = (k) => 'Option ' + (k + 1);
    const mixBase = {
      name: 'Your mix', accentIdx: O[mp.palette].accentIdx, buttons: O[mp.palette].buttons && [pd.ui], mix: O[mp.palette].mix, look: O[mp.palette].look, gradient: O[mp.palette].gradient,
      palettes: [palNow].concat(O[mp.palette].palettes.filter(pl => pl.length === palNow.length && pl.some((c, k) => !pd.colors[k].locked && c[1] !== palNow[k][1]))), words: uniq([[wd.wordFont, wd.track]].concat(O[mp.word].words)),
      types: uniq([[td.display, td.body]].concat(O[mp.type].types)), voices: uniq([{ tone: vd.toneArr, headline: vd.headline, micro: vd.micro }].concat(O[mp.voice].voices)),
      images: rd.imgs.map(x => [x[0], x[1]]), imgPool: O[mp.refs].imgPool,
      reason: 'Your own combination: the wordmark from ' + L(mp.word) + ', the palette from ' + L(mp.palette) + ', typography from ' + L(mp.type) + ', imagery from ' + L(mp.refs) + ', and the voice from ' + L(mp.voice) + '. Regenerating a section stays within the direction that piece came from.',
      match: ['Wordmark · ' + L(mp.word), 'Palette · ' + L(mp.palette), 'Type · ' + L(mp.type), 'Imagery · ' + L(mp.refs), 'Voice · ' + L(mp.voice)],
      tradeoff: 'Pieces from different directions can clash. Check the UI preview and the moodboard to see them together.',
      from: { picks: mp, parts: {} }
    };
    Object.keys(mp).forEach(k => { mixBase.from.parts[k] = this.mixParts(dd[mp[k]])[k]; });
    const ov = s.ov.slice(0, 3); while (ov.length < 3) ov.push({});
    ov[3] = { swLock: pd.colors.map(c => c.locked), uiFixed: pd.locks.ui ? pd.ui : null, images: rd.imgs.map(x => x.slice()),
      lock: { word: wd.locks.word, type: td.locks.type, voice: vd.locks.voice } };
    this.setState({ mixBase, ov, mixPick: mp, option: 3, view: 'dir', edit: null });
    this.showToast(had ? 'Updated your mix from its options.' : 'Created your custom direction. It is now the Your mix tab.');
  }

  renderVals() {
    const s = this.state, f = s.f;
    const set = (patch) => this.setState(patch);
    const toggleIn = (key, v) => () => { const a = s[key]; set({ [key]: a.includes(v) ? a.filter(x => x !== v) : a.concat([v]) }); };
    const on = (b) => b ? { bg: 'var(--color-action)', fg: '#FFFFFF' } : { bg: '#FFFFFF', fg: 'var(--color-ink)' };
    // Moving between brief steps drops blank competitor, domain, tagline, brand and user rows.
    const goStep = (n, then) => {
      const keep = (key, ok) => { const a = s[key].filter(ok); return a.length < s[key].length ? { [key]: a } : {}; };
      const brandOk = b => !blank((b.name || '') + (b.why || ''));
      this.setState(Object.assign({ step: n },
        keep('comps', c => !blank([c.name, c.url, c.color, c.why].join(''))), keep('domains', d => !blank(d)),
        keep('taglines', t => !blank(t)), keep('brandsA', brandOk), keep('brandsD', brandOk),
        keep('users', u => !blank(USER_FIELDS.map(k => u[k] || '').join('')))), then);
    };

    const stepNames = ['General', 'Branding', 'Audience', 'Voice', 'Review'];
    const steps = stepNames.map((label, k) => {
      const n = k + 1;
      return { label, current: s.step === n ? 'step' : undefined, pick: () => goStep(n) };
    });

    // The suggested tone words follow who the industry sells to; picked words outside the list stay shown.
    const copy = briefCopy(f.industry);
    const toneChips = s.tone.filter(t => !copy.tone.includes(t)).concat(copy.tone).map(label => Object.assign({ label, on: s.tone.includes(label), toggle: toggleIn('tone', label) }, on(s.tone.includes(label))));
    const treatChips = ['Gradients', 'Neon', 'All caps', 'Drop shadows', 'Pill buttons'].map(label => Object.assign({ label, on: s.avoidT.includes(label), toggle: toggleIn('avoidT', label) }, on(s.avoidT.includes(label))));
    const lookPairs = [['Warm', 'Cool'], ['Serif', 'Sans'], ['Ornate', 'Minimal'], ['Soft', 'Geometric']].map(([a, b], k) => ({
      a, b, onA: s.looks[k] === 'a', onB: s.looks[k] === 'b', bdA: s.looks[k] === 'a' ? 'var(--color-action)' : 'var(--color-grey-1)', bdB: s.looks[k] === 'b' ? 'var(--color-action)' : 'var(--color-grey-1)',
      pickA: () => set({ looks: Object.assign({}, s.looks, { [k]: 'a' }) }), pickB: () => set({ looks: Object.assign({}, s.looks, { [k]: 'b' }) })
    }));
    // Look and feel sliders, in the Figma's order. Each has 5 stops (0-4); the saved looks keep
    // generation's 'a' / 'b' / unset per pair: left of centre picks the left word, right picks the right.
    // Minimalist/Maximalist runs the other way round to the stored Ornate ('a') / Minimal ('b') pair.
    const LOOK_SLIDERS = [
      { k: 0, left: 'Warm', right: 'Cool', l: 'a', r: 'b' },
      { k: 1, left: 'Serif', right: 'Sans Serif', l: 'a', r: 'b' },
      { k: 2, left: 'Minimalist', right: 'Maximalist', l: 'b', r: 'a' },
      { k: 3, left: 'Soft', right: 'Geometric', l: 'a', r: 'b' }
    ];
    const lookSliders = LOOK_SLIDERS.map(d => {
      const pick = s.looks[d.k];
      const val = s.lookSl[d.k] !== undefined ? s.lookSl[d.k] : pick === d.l ? 1 : pick === d.r ? 3 : 2;
      return Object.assign({}, d, { val, unset: s.lookSl[d.k] === undefined && !pick, id: 'f-look-' + d.k, set: (e) => {
        const v = Number(e.target.value), looks = Object.assign({}, s.looks);
        if (v < 2) looks[d.k] = d.l; else if (v > 2) looks[d.k] = d.r; else delete looks[d.k];
        set({ looks, lookSl: Object.assign({}, s.lookSl, { [d.k]: v }) });
      } });
    });
    // Rows of plain fields; with nothing saved yet there's still one empty row to type in.
    const rowsOf = (key, empty) => (s[key].length ? s[key] : [empty]);
    const rowSet = (key, empty, i, field) => (e) => { const a = rowsOf(key, empty).map(x => Object.assign({}, x)); a[i][field] = e.target.value; set({ [key]: a }); };
    const brandRows = (key) => rowsOf(key, { name: '', why: '' }).map((b, i, all) => ({ name: b.name || '', why: b.why || '', setName: rowSet(key, { name: '', why: '' }, i, 'name'), setWhy: rowSet(key, { name: '', why: '' }, i, 'why'), canRemove: all.length > 1, remove: listRm(key, i) }));
    const compRows = () => rowsOf('comps', { name: '', url: '' }).map((c, i, all) => ({ name: c.name || c.url || '', why: c.why || '', setName: rowSet('comps', { name: '', url: '' }, i, 'name'), setWhy: rowSet('comps', { name: '', url: '' }, i, 'why'), canRemove: all.length > 1, remove: listRm('comps', i) }));
    // Voice tone sliders: five snap points stored as 0/25/50/75/100, so generate.js's <40 / >60 reads still hold.
    const voiceSliders = [['warmth', 'Warm', 'Professional', true], ['energy', 'Calm', 'Energetic', true], ['serious', 'Playful', 'Serious', true], ['detail', 'Comprehensive', 'Simple', true]]
      .map(([key, left, right, help]) => ({ key, left, right, help, id: 'f-sl-' + key, val: Math.round((s.sl[key] === undefined ? 50 : s.sl[key]) / 25),
        // Not answered yet: still in the middle and never touched. slSet marks a middle that was chosen.
        unset: (s.sl[key] === undefined || s.sl[key] === 50) && !(s.slSet || {})[key],
        set: (e) => set({ sl: Object.assign({}, s.sl, { [key]: Number(e.target.value) * 25 }), slSet: Object.assign({}, s.slSet, { [key]: true }) }) }));
    const avoidColors = s.avoidC.map(hex => ({ hex, aria: 'Remove ' + hex + ' from the avoid list', remove: () => set({ avoidC: s.avoidC.filter(x => x !== hex) }) }));
    const keepColors = (s.keepC || []).map(hex => ({ hex, aria: 'Remove ' + hex + ' from the keep list', remove: () => set({ keepC: s.keepC.filter(x => x !== hex) }) }));
    const p = s.pk, pHex = hslToHex([p.h, p.s, p.l]), rad = p.h * Math.PI / 180;
    const pk = { open: p.open, mode: p.mode || 'avoid', l: p.l, hex: pHex, hexText: p.text !== null ? p.text : pHex, badHex: !!p.text && !this.hexOk(p.text),
      x: (50 + Math.sin(rad) * p.s / 2).toFixed(1) + '%', y: (50 - Math.cos(rad) * p.s / 2).toFixed(1) + '%' };
    const setPk = (patch) => set({ pk: Object.assign({}, s.pk, patch) });
    const listUpd = (key, i, field) => (e) => { const a = s[key].map(x => (typeof x === 'object' ? Object.assign({}, x) : x)); if (field) a[i][field] = e.target.value; else a[i] = e.target.value; set({ [key]: a }); };
    const listRm = (key, i) => () => set({ [key]: s[key].filter((_, j) => j !== i) });
    // Audience users.
    const blankUser = { who: '', describe: '', problem: '', short: '' };
    const userList = rowsOf('users', blankUser);
    const userRows = userList.map((u, i, all) => Object.assign({ n: i + 1, canRemove: all.length > 1, remove: listRm('users', i) },
      ...USER_FIELDS.map(k => ({ [k]: u[k] || '', ['set' + k[0].toUpperCase() + k.slice(1)]: rowSet('users', blankUser, i, k) }))));
    // Enter, "+" and leaving the box all add through this. Text that's already a chip (any case) only clears the box.
    const fromField = (field, key, make) => () => {
      const v = (s.f[field] || '').trim(); if (!v) return;
      const dup = s[key].some(x => String(x.name ?? x).toLowerCase() === v.toLowerCase());
      set(Object.assign(dup ? {} : { [key]: s[key].concat([make ? make(v) : v]) }, { f: Object.assign({}, s.f, { [field]: '' }) }));
    };
    const onEnter = (fn) => (e) => { if (e.key === 'Enter') { e.preventDefault(); fn(); } };
    // Domains are a stack of plain fields; with none saved yet there's still one empty field to type in.
    const domainRows = s.domains.length ? s.domains : [''];
    const domains = domainRows.map((d, i) => ({ value: d, set: listUpd('domains', i), canRemove: domainRows.length > 1, aria: 'Remove domain ' + (i + 1), remove: listRm('domains', i) }));
    const addDomain = () => set({ domains: domainRows.concat(['']) });
    // Visuals to avoid stay one comma-separated answer in f.avoidOther, which the server fill and exports read.
    const avoidList = (f.avoidOther || '').split(',').map(x => x.trim()).filter(Boolean);
    const setAvoid = (list, extra) => set({ f: Object.assign({}, s.f, { avoidOther: list.join(', ') }, extra) });
    const avoidVisuals = avoidList.map((label, i) => ({ label, aria: 'Remove ' + label, remove: () => setAvoid(avoidList.filter((_, j) => j !== i)) }));
    const addAvoid = () => { const v = (f.avoidIn || '').trim(); if (v) setAvoid(avoidList.concat([v]), { avoidIn: '' }); };
    const taglines = s.taglines.map((t, i) => ({ text: t, set: listUpd('taglines', i), remove: listRm('taglines', i) }));
    const comps = s.comps.map((c, i) => ({ name: c.name, url: c.url, color: c.color || '', setName: listUpd('comps', i, 'name'), setUrl: listUpd('comps', i, 'url'), setColor: (e) => listUpd('comps', i, 'color')({ target: { value: e.target.value.toUpperCase() } }), remove: listRm('comps', i) }));
    const bannedChips = s.banned.map((w, i) => ({ label: w, aria: 'Remove ' + w, remove: listRm('banned', i) }));
    const addBanned = fromField('bannedIn', 'banned');
    const addTone = fromField('toneIn', 'tone');
    const SUGG = ['Patagonia', 'Caterpillar', 'Teenage Engineering', 'Braun', 'Leica', 'Carhartt', 'Muji', 'Stripe'];
    const brandGroup = (key, field, title, inputId) => {
      const q = (s.f[field] || '').trim().toLowerCase();
      const sugg = q ? SUGG.filter(b => b.toLowerCase().includes(q) && !s[key].some(c => c.name === b)).slice(0, 4).map(b => ({ label: b, pick: () => set({ [key]: s[key].concat([{ name: b, why: '' }]), f: Object.assign({}, s.f, { [field]: '' }) }) })) : [];
      return { title, inputId, field, value: s.f[field], sugg, hasSugg: sugg.length > 0, add: fromField(field, key, v => ({ name: v, why: '' })),
        cards: s[key].map((b, i) => ({ name: b.name, why: b.why, aria: 'Remove ' + b.name, whyAria: 'Why ' + b.name, setWhy: listUpd(key, i, 'why'), remove: listRm(key, i) })) };
    };
    const brandGroups = [brandGroup('brandsA', 'brandAIn', 'Brands you admire, and why', 'f-ba')];
    const refCards = s.refs.map(label => {
      const avoid = s.refTags[label] === undefined ? label === 'Neon sign' : s.refTags[label];
      return Object.assign({ label, avoid, tag: avoid ? 'Avoid' : 'Admire', removeAria: 'Remove ' + label, toggle: () => set({ refTags: Object.assign({}, s.refTags, { [label]: !avoid }) }), remove: () => set({ refs: s.refs.filter(x => x !== label) }) }, on(avoid));
    });

    // Audience counts each user's four fields on their own (2 users = 8 fields).
    const userFields = userList.flatMap((u, i) => USER_FIELDS.map(k => [`User ${i + 1} ${k}`, u[k] || '', 3, `f-user-${i}-${k}`]));
    // [label, the answer as text, its step, the field to focus there]
    const core = [
      ['Incubation name', f.name, 1, 'f-name'], ['Legal name', f.legal, 1, 'f-legal'], ['Company description', f.desc, 1, 'f-desc'],
      ['Industry', f.industry === 'other' ? f.industryOther : f.industry, 1, 'f-industry'], ['Name meaning', f.meaning, 2, 'f-meaning'], ['Taglines or keywords', s.taglines.join(', '), 2, 'f-taglines'],
      ['Imagery', f.imagery, 2, 'f-imagery'], // Look and feel is answered once all four sliders are set; the row opens at the first one that isn't.
      ['Look and feel', lookSliders.some(l => l.unset) ? '' : lookWords(s.looks, s.lookSl).join(', ') || 'No preference', 2, (lookSliders.find(l => l.unset) || lookSliders[0]).id],
      ['Main competitor', s.comps.map(c => c.name || c.url).join(', '), 2, 'f-comp-0'], ['Tones', s.tone.join(', '), 4, 'f-toneIn'], ['Words to avoid', s.banned.join(', '), 4, 'f-banned']
    ].concat(userFields);
    const missing = core.filter(c => blank(c[1])).length;
    // Refinements Generate would discard; followOv() itself only sets an empty lock and voiceV.
    const refined = s.comments.length > 0 || !!s.mixBase || s.ov.some(o => o && (Object.keys(o).some(k => k !== 'lock' && k !== 'voiceV') || Object.values(o.lock || {}).some(Boolean)));
    // Review: one row per step, counting its required fields. The button opens that step at its first empty field.
    const reviewSteps = [[1, 'General'], [2, 'Branding'], [3, 'Audience'], [4, 'Voice']].map(([st, name]) => {
      const fields = core.filter(c => c[2] === st), gaps = fields.filter(c => blank(c[1])), first = gaps[0];
      const ok = gaps.length === 0, n = gaps.length;
      return { name, ok, label: ok ? `${fields.length}/${fields.length} Complete` : `Missing ${n} ${n === 1 ? 'Field' : 'Fields'}`,
        aria: ok ? `Edit ${name}, all ${fields.length} required fields complete` : `Go to ${name}, ${n} required ${n === 1 ? 'field' : 'fields'} missing`,
        go: () => goStep(st, () => { const el = first && first[3] && document.getElementById(first[3]); if (el) el.focus(); }) };
    });

    const genLabels = ['Reading your answers', 'Locking what is decided', 'Generating three directions', 'Checking contrast and fonts', 'Pulling reference images'];
    // The loading screen's status line and the least its percentage shows (see loading.js).
    const genLabel = genLabels[Math.min(s.genStep, genLabels.length - 1)], genFloor = GEN_FLOORS[Math.min(s.genStep, GEN_FLOORS.length - 1)];

    // Directions start photo searches and downloads, so they're only built on the screens that show them.
    const cur = ['gen', 'out', 'meet', 'handoff'].includes(s.screen) ? this.current() : null;
    const OPT = cur ? this.opts() : [];
    const optTabs = OPT.map((o, k) => ({ label: k === 3 ? 'Your mix' : 'Option ' + (k + 1), name: k === 3 ? 'Custom direction' : o.name, rec: !!o.recommended, on: s.option === k, pick: () => set({ option: k, edit: null, draft: null, view: 'dir' }) }));

    const SECTION_IDS = ['word', 'palette', 'type', 'refs', 'preview', 'voice'];
    const secNames = { word: 'Wordmark', palette: 'Palette', ui: 'UI primary', type: 'Typography', refs: 'Reference imagery', preview: 'Visualization', voice: 'Copy identity' };
    const sec = {};
    SECTION_IDS.forEach(id => {
      const editing = s.edit === id;
      sec[id] = {
        editing, editLabel: editing ? 'Done' : 'Edit',
        toggleEdit: () => set({ edit: editing ? null : id })
      };
    });

    const heights = ['40%', '65%', '50%', '85%', '60%', '75%', '45%'];
    const bars = (cur ? heights : []).map((h, k) => ({ h, c: k === 3 ? cur.accent : cur.primary }));
    const typeScale = cur && typeScaleOf(cur);
    const avoided = s.avoidC.filter(h => cur && cur.colors.some(c => c.show.toUpperCase() === h.toUpperCase()));
    const oi = s.option, myC = s.comments.filter(c => c.opt === oi);
    if (cur) Object.keys(sec).forEach(id => {
      const locked = !!cur.locks[id], busy = !!(s.regenBusy || {})[s.option + ':' + id];
      Object.assign(sec[id], cur.lk(locked, secNames[id].toLowerCase()), {
        busy, asking: (s.regenBusy || {})[s.option + ':' + id] === 'ai', regenLabel: busy ? 'Regenerating…' : 'Regenerate',
        regen: () => busy ? null : locked ? this.showToast(secNames[id] + ' is locked. Unlock it to regenerate.') : this.doRegen([id]),
        toggleLock: () => {
          const o = this.state.ov[oi] || {};
          if (id === 'palette') { const v = !locked; this.setOvAt(oi, { swLock: cur.colors.map(() => v), hex: cur.colors.map(c => c.show), names: cur.colors.map(c => c.name) }); }
          else if (id === 'refs') this.setOvAt(oi, { images: cur.imgs.map(x => [x[0], x[1], !locked]) });
          else this.setOvAt(oi, { lock: Object.assign({}, o.lock, { [id]: !locked }) });
        }
      });
    });
    const ST = { open: ['Open', 'var(--color-grey-1)', 'var(--color-ink)'], thinking: ['AI working', 'var(--color-grey-1)', 'var(--color-ink)'], proposed: ['Suggestion ready', '#FFFFFF', 'var(--color-ink)'], applied: ['Applied', 'var(--color-ink)', '#FFFFFF'] };
    const cm = {};
    const asked = (c) => !!this._asking && this._asking.has(s.projectId + ':' + c.id);
    const mkC = (c) => {
        const p = c.prop || {}, st = ST[c.status];
        return {
          id: c.id, num: c.num, label: c.label, text: c.text, status: st[0], stBg: st[1], stFg: st[2],
          canApply: c.status === 'open' || (c.status === 'thinking' && !asked(c)), thinking: c.status === 'thinking' && asked(c), proposed: c.status === 'proposed' && !!c.prop,
          summary: p.summary || '', isColors: p.kind === 'colors', isText: p.kind === 'text', isWord: p.kind === 'word', isImages: p.kind === 'images', isType: p.kind === 'type',
          swaps: p.swaps || [], typeRows: p.kind === 'type' ? [['Before', p.bType], ['After', p.aType]] : [], sample: p.sample || [],
          bSw: (p.before || []).map(hex => ({ hex })), aSw: (p.after || []).map(hex => ({ hex })), bText: p.bText || '', aText: p.aText || '',
          bFont: p.bFont || '', bTrack: p.bTrack || '', aFont: p.aFont || '', aTrack: p.aTrack || '',
          apply: () => this.applyAI(c.id), accept: () => this.accept(c.id),
          error: c.error || '', idle: c.status === 'thinking' && !asked(c) ? "This edit didn't finish." : '',
          // Rejected summaries go back to the AI, so "Try another version" proposes something else.
          reject: () => this.updComment(c.id, { status: 'open', prop: null, tries: (c.tries || 0) + 1, rejected: (c.rejected || []).concat(p.summary || []).slice(-3) }),
          isApplied: c.status === 'applied', where: secNames[c.sec] === c.label ? c.label : secNames[c.sec] + ' · ' + c.label, href: '#sec-' + c.sec,
          started: c.started || Date.now(), cancel: () => this.cancelAI(c.id),
          // Removing takes the request off the list; an applied change stays (Undo or Regenerate changes it).
          remove: () => { this.setState({ comments: this.state.comments.filter(x => x.id !== c.id) }); this.showToast(c.status === 'applied' ? 'Removed from the list. The change stays.' : 'Removed from the list.'); }
        };
    };
    SECTION_IDS.forEach(id => {
      const list = myC.filter(c => c.sec === id).map(mkC);
      cm[id] = { composing: !!(s.draft && s.draft.sec === id), has: list.length > 0, list };
    });
    const allCm = myC.map(mkC);
    const pinMap = { word: ['word', 'mark', 'Wordmark'], wordDark: ['word', 'dark', 'Wordmark on dark'], palUsage: ['palette', 'usage', 'Palette in use'],
      typeDisplay: ['type', 'display', 'Header typeface'], typeBody: ['type', 'body', 'Body typeface'], preview: ['preview', 'preview', 'Product UI'], landing: ['preview', 'landing', 'Landing page'],
      voiceHead: ['voice', 'headline', 'Sample headline'], voiceTone: ['voice', 'tone', 'Interface copy'] };
    if (cur) [0, 1, 2, 3].forEach(k => { pinMap['img' + k] = ['refs', k, cur.imageCards[k].name]; });
    const pins = {}, pinSel = {}; Object.keys(pinMap).forEach(k => { const v = pinMap[k]; pins[k] = () => this.startComment(v[0], v[1], v[2]); pinSel[k] = this.isPicked(v[0], v[1]); });
    const pieces = {};
    Object.keys(pinMap).forEach(k => {
      const v = pinMap[k], img = v[0] === 'refs' ? cur.imageCards[v[1]] : null, canLock = v[0] !== 'preview';
      pieces[k] = { label: v[2], comment: pins[k], locked: img ? img.locked : canLock && sec[v[0]].locked,
        toggleLock: img ? img.pin : (canLock ? sec[v[0]].toggleLock : null), lockName: img ? v[2].toLowerCase() : secNames[v[0]].toLowerCase(),
        // The moodboard's hover label: what Lock holds (a whole section, or one photo). The aria-labels keep the photo's own name.
        what: img ? 'Image' : (canLock ? secNames[v[0]] : v[2]) };
    });
    const dItems = (s.draft && s.draft.items) || [];
    const draftItems = dItems.map(it => ({ label: secNames[it.sec] === it.label ? it.label : secNames[it.sec] + ' · ' + it.label, aria: 'Remove ' + it.label, remove: () => this.startComment(it.sec, it.target, it.label) }));
    const openN = myC.filter(c => c.status !== 'applied').length;

    const mp = s.mixPick, ROWS = [['word', 'Wordmark'], ['palette', 'Palette'], ['type', 'Type'], ['refs', 'Imagery'], ['voice', 'Voice']];
    const pickCell = (row, k) => { const onn = mp[row] === k; return { on: onn, label: onn ? 'Picked' : 'Use this', bg: onn ? 'var(--color-action)' : '#FFFFFF', fg: onn ? '#FFFFFF' : 'var(--color-ink)', pick: () => set({ mixPick: Object.assign({}, mp, { [row]: k }) }) }; };
    const cols = (cur ? [0, 1, 2] : []).map(k => {
      const d = this.optionData(k, true), pk = {}; ROWS.forEach(r => { pk[r[0]] = pickCell(r[0], k); });
      return Object.assign({}, d, { rec: d.recommended, imgTop: d.imageCards.slice(0, 3), open: () => set({ option: k, view: 'dir' }), pk });
    });
    const mixSummary = ROWS.map(r => r[1] + ' from Option ' + (mp[r[0]] + 1)).join(' · ');
    // On the mix, each part whose option has changed since the mix was made says so.
    const mixStale = {};
    if (s.option === 3) this.mixStale(cols).forEach(k => { mixStale[k] = 'Option ' + (s.mixBase.from.picks[k] + 1) + "'s " + secNames[k].toLowerCase() + ' has changed since you made this mix.'; });


    return {
      ...flowVals(this),
      ...projectVals(this),
      isStart: s.screen === 'start', isBrief: s.screen === 'brief', isGen: s.screen === 'gen', isOut: s.screen === 'out',
      toBrief: () => set({ screen: 'brief', step: 1 }),
      // Back from General: the same cleanup as moving between steps, then the onboarding screen.
      toStart: () => goStep(s.step, () => this.setState({ screen: 'start' })),
      steps, stepNow: s.step, stepPct: (s.step / stepNames.length * 100) + '%', isS1: s.step === 1, isS2: s.step === 2, isS3: s.step === 3, isS4: s.step === 4, isS5: s.step === 5, notLast: s.step < 5,
      nextStep: () => goStep(Math.min(5, s.step + 1)),
      mockIntro: /^\[.*\]$/.test((f.desc || '').trim()) ? '' : this.short(f.desc, 180),
      // The person's own working tagline reads truer in the mockup hero than the archetype's sample headline.
      mockHeadline: this.short(s.taglines.find(t => (t || '').trim() && !/^\[.*\]$/.test(t.trim())), 80), briefDesc: this.short(f.desc, 280),
      banned: s.banned, bannedChips, addBanned, bannedKey: onEnter(addBanned),
      f, onField: (e) => { const k = e.target.name; set({ f: Object.assign({}, s.f, { [k]: e.target.value }) }); },
      // On each brief step's wrapper: a text answer loses its outer spaces when focus leaves it.
      // Reads the latest state: an add box's own blur may have just added its text and cleared it in this same event.
      trimField: (e) => { const k = e.target.name; this.setState(st => { const v = st.f[k]; return typeof v === 'string' && v !== v.trim() ? { f: Object.assign({}, st.f, { [k]: v.trim() }) } : null; }); },
      avoidVisuals, avoidKey: onEnter(addAvoid),
      domains, addDomain,
      addTone, toneKey: onEnter(addTone), toneHint: s.tone.length > 5 ? 'Three to five words give the clearest direction. More tend to cancel out.' : '', taglines, addTagline: () => set({ taglines: s.taglines.concat(['']) }),
      brandGroups, comps, compHint: s.comps.length > 5 ? 'Five main competitors are enough. Each one with a color narrows the palette.' : '', industries: INDUSTRIES, addComp: () => set({ comps: s.comps.concat([{ name: '', url: '' }]) }),
      domainShown: s.domains[0] || 'yourname.com',
      toneChips, treatChips, lookPairs, lookSliders, voiceSliders,
      taglinesText: s.taglines.join('\n'), setTaglines: (e) => set({ taglines: e.target.value.split('\n') }),
      brandsAdmired: brandRows('brandsA'), addBrandA: () => set({ brandsA: rowsOf('brandsA', { name: '', why: '' }).concat([{ name: '', why: '' }]) }),
      userRows, addUser: () => set({ users: userList.concat([Object.assign({}, blankUser)]) }),
      brandsDisliked: brandRows('brandsD'), addBrandD: () => set({ brandsD: rowsOf('brandsD', { name: '', why: '' }).concat([{ name: '', why: '' }]) }),
      compRows: compRows(), addCompRow: () => set({ comps: rowsOf('comps', { name: '', url: '' }).concat([{ name: '', url: '' }]) }), avoidColors, keepColors, pk,
      // The generator builds on the first three keep colors only (seeds in generate.js).
      // Opens on a neutral grey, not whatever was last picked.
      openPicker: (mode = 'avoid') => setPk({ open: !(p.open && (p.mode || 'avoid') === mode), mode, text: null, h: 0, s: 0, l: 50 }), closePicker: () => setPk({ open: false }),
      pickWheel: (e) => {
        const r = e.currentTarget.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2;
        const sat = Math.min(100, Math.round(Math.sqrt(dx * dx + dy * dy) / (r.width / 2) * 100));
        const hue = Math.round((Math.atan2(dx, -dy) * 180 / Math.PI + 360) % 360);
        setPk({ h: hue, s: sat, text: null });
      },
      setPickL: (e) => setPk({ l: Number(e.target.value), text: null }),
      setPickHex: (e) => { const v = e.target.value; if (this.hexOk(v)) { const hsl = this.hex2hsl(v); setPk({ h: hsl[0], s: hsl[1], l: hsl[2], text: v }); } else { setPk({ text: v }); } },
      addPicked: () => {
        if (p.text && !this.hexOk(p.text)) return; // The button is disabled too; this covers Enter.
        const h = (p.text && this.hexOk(p.text)) ? p.text.toUpperCase() : pHex, key = p.mode === 'keep' ? 'keepC' : 'avoidC', list = s[key] || [];
        set({ [key]: list.includes(h) ? list : list.concat([h]), pk: Object.assign({}, s.pk, { open: false, text: null }) });
      },
      // The hosted build hides the four sample photos until real uploads exist; local demo keeps them.
      refsAdded: s.refs.length > 0, addRefs: accounts.canFill ? null : () => set({ refs: ['Corten steel', 'Sand dune', 'Industrial stair', 'Neon sign'] }), refCards,
      reviewSteps, hasMissing: missing > 0,
      fillSample: () => { const smp = this.sampleState(); const nf = Object.assign({}, smp.f); Object.keys(s.f).forEach(k => { if (s.f[k]) nf[k] = s.f[k]; }); const patch = { f: nf }; Object.keys(smp).forEach(k => { if (k === 'f') return; const cur = s[k]; const empty = Array.isArray(cur) ? cur.length === 0 : (cur && typeof cur === 'object' ? Object.keys(cur).length === 0 : !cur); if (empty) patch[k] = smp[k]; }); set(patch); },
      generate: () => {
        if (missing > 0) return;
        const before = s.dirs; // Kept if the AI makes nothing, so a failed Generate loses no directions.
        set({ screen: 'gen', genStep: 0, dirs: null, aiAnswer: null }); clearInterval(this._g);
        this._gens = (this._gens || 0) + 1; // A Regenerate still running belongs to the directions before.
        const ask = this.askModel();
        this._g = setInterval(() => {
          const n = this.state.genStep + 1;
          if (n <= 4) return this.setState({ genStep: n });
          if (this._aiWait === ask) return; // The AI is still answering; askModel's time limit ends the wait.
          clearInterval(this._g);
          // The hosted version makes directions only with the AI: without it, back to Review, and say why.
          // The rules' directions built while waiting are dropped too, so Back to results can't show them.
          if (ask.failed) { this._genKey = this._genIn = null; this.setState({ screen: 'brief', step: 5, dirs: before }); return this.showToast(ask.message || AI_DOWN, null, 8000); }
          const rec = this.generated().recommended || 0;
          this.setState({ screen: 'out', option: rec, mixPick: { word: rec, palette: rec, type: rec, refs: rec, voice: rec }, ov: this.followOv(), mixBase: null, comments: [], view: 'dir', draft: null, darkPrev: false, cmode: false, meeting: Object.assign({}, this.state.meeting, { marks: {}, notice: null, agreedRound: null }) });
        }, 650);
      },
      genLabel, genFloor,
      backToBrief: () => set({ screen: 'brief', step: 5 }),
      // The stored directions remember the answers they came from, so this also works after a reload.
      canReturn: (s.dirs ? s.dirs.in : this._genIn) === this.genInputs(), backToResults: () => set({ screen: 'out' }), genLoses: refined,
      // Stored directions made from other answers: still viewable, but Generate is what brings them up to date.
      oldDirs: !!s.dirs && s.dirs.in !== this.genInputs(), hasMix: !!s.mixBase,
      startOver: () => { clearInterval(this._g); clearTimeout(this._t); this.setState(Object.assign(JSON.parse(JSON.stringify(this._init)), { screen: 'start', user: s.user, projectId: s.projectId, projects: s.projects, saveStatus: s.saveStatus })); },
      optTabs, allMenu: s.allMenu, toggleAll: () => set({ allMenu: !s.allMenu }),
      cur, wordUpper: (f.name || 'Name').toUpperCase(),
      // A wordmark never breaks inside a word: it shrinks until its longest word fits its box (a .word-box
      // parent). 0.8em is a wide capital letter. Spacing is in em, so it shrinks with the letters, and the
      // same space is added in front, since spacing trails every letter and would pull the word off centre.
      wordFit: (px, trackPx) => { const n = Math.max(...(f.name || 'Name').trim().split(/\s+/).map(w => w.length)), t = (parseFloat(trackPx) || 0) / px, em = t.toFixed(3) + 'em'; return { fontSize: `min(${px}px, calc(100cqi / ${(n * (0.8 + t) + t).toFixed(2)}))`, letterSpacing: em, paddingLeft: em, textAlign: 'center', overflowWrap: 'normal' }; },
      whyTitle: s.option === 3 ? 'About your custom mix' : (cur && cur.recommended ? 'Why we recommend Option ' + (s.option + 1) : 'How Option ' + (s.option + 1) + ' compares to the recommendation'),
      matchLabel: s.option === 3 ? 'Built from' : OPT[s.option] && OPT[s.option].searchTerms ? 'Mood' : 'Matches your brief on',
      // The fonts in use lead the list: a select whose value isn't among its options shows the first option instead.
      sec, fonts: [...new Set([...(cur ? [cur.wordFont, cur.display, cur.body] : []), 'Anta', 'Oxanium', 'Chakra Petch', 'Archivo Black', 'Archivo', 'Barlow', 'IBM Plex Sans', 'Work Sans'])],
      setWordFont: (e) => this.lockOv('word', 'Wordmark', { wordFont: e.target.value, track: cur.track }), setTrack: (e) => this.lockOv('word', 'Wordmark', { track: Number(e.target.value), wordFont: cur.wordFont }),
      setDisplay: (e) => this.lockOv('type', 'Typography', { display: e.target.value, body: cur.body }), setBody: (e) => this.lockOv('type', 'Typography', { body: e.target.value, display: cur.display }),
      avoidNote: avoided.length ? 'Warning: ' + avoided.join(', ') + ' is on your avoid list.' : '',
      bars, typeScale, hasToast: !!s.toast, toast: s.toast,
      hasUndo: !!(s.undo && s.toast),
      doUndo: () => {
        const u = s.undo; if (!u) return;
        const ov = s.ov.slice(); ov[u.i] = u.prev; const patch = { ov, toast: '', undo: null };
        if (u.meeting) { patch.meeting = u.meeting; patch.screen = 'meet'; }
        if (u.cid) patch.comments = s.comments.map(c => c.id === u.cid ? Object.assign({}, c, { status: 'proposed' }) : c);
        clearTimeout(this._t); set(patch);
      },
      isDir: s.view === 'dir', isCmp: s.view === 'cmp', 
      viewDir: () => set({ view: 'dir' }), viewCmp: () => set({ view: 'cmp', edit: null, draft: null }),
      vDirBg: s.view === 'dir' ? 'var(--color-action)' : 'transparent', vDirFg: s.view === 'dir' ? '#FFFFFF' : 'var(--color-ink)',
      vCmpBg: s.view === 'cmp' ? 'var(--color-action)' : 'transparent', vCmpFg: s.view === 'cmp' ? '#FFFFFF' : 'var(--color-ink)',
      darkPrev: s.darkPrev, toggleDark: () => set({ darkPrev: !s.darkPrev }),
      bentoBg: s.darkPrev && cur ? cur.light : 'transparent', bentoPad: s.darkPrev ? '14px' : '0',
      cmode: s.cmode, cid: s.cid, toggleCmode: () => set({ cmode: !s.cmode, draft: null }),
      cmodeLabel: 'AI editing' + (openN ? ' · ' + openN : ''),
      fresh: this._regens || {},
      regenAll: () => this.doRegen(['word', 'palette', 'type', 'refs', 'voice']),
      regenAllBusy: Object.keys(s.regenBusy || {}).some(k => k.startsWith(s.option + ':')),
      cm, pins, pinSel, pieces, allCm, draftItems, hasDraftItems: dItems.length > 0, noDraftItems: dItems.length === 0,
      panelPad: s.cmode ? 'var(--ai-panel-w, 380px)' : '0', cmCount: myC.length === 1 ? '1 edit' : myC.length + ' edits',
      draft: s.draft || { items: [], text: '' },
      sendBg: dItems.length && s.draft && s.draft.text.trim() ? 'var(--color-action)' : 'var(--color-grey-2)',
      setDraft: (e) => set({ draft: Object.assign({ items: [] }, s.draft, { text: e.target.value }) }),
      cancelDraft: () => set({ draft: { items: [], text: '' } }),
      postComment: () => {
        const d = s.draft || { items: [], text: '' };
        if (!d.items.length) { this.showToast('Click a piece of the moodboard to add it first.'); return; }
        if (!d.text.trim()) { this.showToast('Say what you want changed.'); return; }
        let id = s.cid;
        const last = myC.reduce((n, c) => Math.max(n, c.num || 0), 0); // Counting would repeat a number once one is removed from the list.
        const add = d.items.map((it, k) => { id++; return { id, num: last + k + 1, opt: oi, sec: it.sec, target: it.target, label: it.label, text: d.text.trim(), status: 'thinking', tries: 0, started: Date.now() }; });
        set({ comments: s.comments.concat(add), cid: id, draft: { items: [], text: '' } });
        // Marked as asked right away, so they read "working" while they wait their turn.
        const asking = this._asking || (this._asking = new Map());
        add.forEach((c, k) => {
          const key = s.projectId + ':' + c.id;
          asking.set(key, null);
          // One cancelled while it waited its turn is not sent.
          setTimeout(() => { if (this.state.projectId === s.projectId && asking.has(key)) this.applyAI(c.id); else asking.delete(key); }, k * 450);
        });
      },
      cols, mixSummary, mixBtn: s.mixBase ? 'Update your mix' : 'Create custom direction', createMix: () => this.createMix(),
      mixStale, updateMix: () => this.createMix(s.mixBase.from.picks),
      // Last, so the hosted build's brief-review values replace the local ones (fillSample).
      ...materialVals(this)
    };
  }

  render() {
    return <Root vm={this.renderVals()} />;
  }
}
