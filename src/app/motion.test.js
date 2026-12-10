import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";

// The Motion rules in AGENTS.md that can be checked by reading the source.
const dir = new URL("../styles/", import.meta.url);
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".css")).map((f) => ({ f, css: fs.readFileSync(new URL(f, dir), "utf8").replace(/\/\*[\s\S]*?\*\//g, "") }));
const motion = files.flatMap(({ f, css }) =>
  [...css.matchAll(/(?:^|[;{])\s*(transition|animation):\s*([^;}]+)/gm)].map((m) => ({ where: `${f}: ${m[0].trim()}`, kind: m[1], value: m[2] })));

// The checks below read the shorthands, so a longhand would slip past them. transition-property
// carries no time or curve.
test("timing is written in the transition and animation shorthands", () => {
  for (const { f, css } of files) assert.doesNotMatch(css, /\b(?:transition|animation)-(?:duration|timing-function|delay)\s*:/, `${f} sets timing in a longhand`);
});
const ms = (s) => [...s.matchAll(/(\d*\.?\d+)(ms|s)\b/g)].map(([, n, unit]) => n * (unit === "s" ? 1000 : 1));
// A transition list split at its top-level commas (a var() fallback has its own).
const segments = (value) => {
  const out = [""];
  let depth = 0;
  for (const ch of value) {
    depth += ch === "(" ? 1 : ch === ")" ? -1 : 0;
    if (ch === "," && !depth) out.push("");
    else out[out.length - 1] += ch;
  }
  return out.map((s) => s.trim());
};
// Rule C: a highlight holds its tint up to 1s; each fade takes under 300ms.
const HIGHLIGHT = /^highlight\b/;

test("every transition and animation names a shared curve and runs under 300ms", () => {
  assert.ok(motion.length > 5, "found the stylesheets' transitions");
  for (const { where, value } of motion) {
    if (value.trim() === "none") continue;
    for (const seg of segments(value)) {
      // An instant step (visibility after a fade) has no curve to name.
      if (ms(seg)[0] === 0) continue;
      assert.match(seg, /var\(--ease-(out|in-out|drawer|pop|stroke|soft)\)/, `${where} names no shared curve`);
      assert.doesNotMatch(seg.replace(/--[\w-]+/g, ""), /\b(ease|ease-in|ease-out|ease-in-out|linear)\b|^all\b/, `${where} uses a built-in curve or transitions all`);
      // Rule B: the tall unfold's real time is set by expandMotion (glide.test.js); 220ms is its fallback.
      if (!HIGHLIGHT.test(seg)) for (const n of ms(seg)) assert.ok(n <= 300, `${where} runs longer than 300ms`);
    }
  }
});

test("a highlight fades in and out in under 300ms each and holds its tint up to 1s", () => {
  const css = files.map((x) => x.css).join("\n");
  const [, from, to] = /@keyframes highlight \{\s*(\d+)%,\s*(\d+)%/.exec(css);
  const uses = motion.filter(({ value }) => HIGHLIGHT.test(value));
  assert.ok(uses.length > 0);
  for (const { where, value } of uses) {
    const d = ms(value)[0];
    assert.ok((d * from) / 100 < 300 && (d * (100 - to)) / 100 < 300, `${where} fades too slowly`);
    assert.ok((d * (to - from)) / 100 <= 1000, `${where} holds longer than 1s`);
  }
});

test("a stagger steps 20 to 80ms and its last piece starts within 240ms", () => {
  const delays = [...new Set([...files.map((x) => x.css).join("\n").matchAll(/--arrive-delay:\s*(\d+)ms/g)].map((m) => Number(m[1])))].sort((a, b) => a - b);
  assert.ok(delays.length > 0);
  delays.forEach((d, k) => assert.ok(d - (delays[k - 1] || 0) >= 20 && d - (delays[k - 1] || 0) <= 80, `a ${d}ms stagger step`));
  assert.ok(delays.at(-1) <= 240);
});

test("the shared curves are defined", () => {
  const tokens = fs.readFileSync(new URL("tokens.css", dir), "utf8");
  for (const name of ["--ease-out", "--ease-in-out", "--ease-drawer", "--ease-pop", "--ease-stroke", "--ease-soft"]) assert.match(tokens, new RegExp(`${name}: cubic-bezier\\(`));
});

// Each stylesheet's rules outside its reduced-motion blocks, and the text of those blocks.
const REDUCED = /@media \(prefers-reduced-motion: (?:reduce|no-preference)\) \{[\s\S]*?\n\}/g;
const rules = (css) => [...css.replace(REDUCED, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selectors: m[1].split(",").map((s) => s.trim()), body: m[2] }));
const timed = (body) => /(?:^|;)\s*(?:transition|animation):\s*(?!none)([^;]+)/.exec(body)?.[1];

test("everything that moves turns its movement off under reduced motion", () => {
  for (const { f, css } of files) {
    const reduced = (css.match(REDUCED) || []).join("\n");
    const movingFrames = [...css.matchAll(/@keyframes ([\w-]+) \{([\s\S]*?)\n\}/g)].filter((m) => /transform/.test(m[2])).map((m) => m[1]);
    for (const { selectors, body } of rules(css)) {
      const value = timed(body);
      if (!value || !(/transform|grid-template-rows/.test(value) || movingFrames.some((k) => value.includes(k)))) continue;
      for (const sel of selectors) {
        // A selector with no class (the dropdown's list) must appear in a reduced-motion block as written.
        const subject = [...sel.matchAll(/\.([\w-]+)/g)].pop()?.[1];
        assert.ok(subject ? new RegExp(`\\.${subject}(?![\\w-])`).test(reduced) : reduced.includes(sel), `${f}: ${sel} moves with no reduced-motion rule`);
      }
    }
  }
});

// The shared times: 120ms for a hover, 150ms in and 100ms out for something small that opens, 200ms
// in and 150ms out for something large or a screen.
const TIMES = [0, 100, 120, 150, 200];
// Custom on purpose, each explained where it is written: the unfold (its height sets its time), the
// onboarding sidebar's stroke and ring, the splash curtain, Regenerate's turning arrow, the highlight.
const CUSTOM = /unfold|onboard-step|splash|regen-icon|data-highlight/;

test("times come from the shared set unless the motion is custom on purpose", () => {
  for (const { f, css } of files) {
    for (const { selectors, body } of rules(css)) {
      const value = timed(body);
      if (!value || selectors.every((s) => CUSTOM.test(s))) continue;
      for (const n of ms(value)) assert.ok(TIMES.includes(n), `${f}: ${selectors[0]} takes ${n}ms; use ${TIMES.slice(1).join(", ")} or add it to CUSTOM with its reason`);
    }
  }
});

test("an exit is quicker than its entrance", () => {
  let pairs = 0;
  for (const { f, css } of files) {
    const all = rules(css).flatMap(({ selectors, body }) => (timed(body) ? selectors.map((sel) => ({ sel, d: Math.max(...ms(timed(body))) })) : []));
    for (const a of all) {
      for (const b of all) {
        // b is a's state: a's selector with an attribute added, or scoped by one ([data-condensed] .x).
        if (a === b || !(b.sel.replace(/\[[^\]]*\]/g, "") === a.sel || (b.sel.endsWith(` ${a.sel}`) && b.sel.includes("[")))) continue;
        const [enter, exit] = b.sel.includes("[data-closing]") ? [a, b] : [b, a];
        assert.ok(exit.d < enter.d, `${f}: ${exit.sel} (${exit.d}ms) leaves no quicker than ${enter.sel} (${enter.d}ms) arrives`);
        pairs++;
      }
    }
  }
  assert.ok(pairs >= 5, "found the enter and exit pairs");
});

const src = new URL("../", import.meta.url);
const scripts = fs.readdirSync(src, { recursive: true }).filter((f) => /\.jsx?$/.test(f) && !f.endsWith(".test.js")).map((f) => ({ f, js: fs.readFileSync(new URL(f, src), "utf8") }));

test("scripts glide rather than use the browser's smooth scroll", () => {
  for (const { f, js } of scripts) assert.doesNotMatch(js, /behavior:\s*["']smooth/, `${f} uses the browser's smooth scroll; use glideIntoView`);
});

test("motion in scripts uses the shared curves and stays under 300ms", () => {
  const tokens = fs.readFileSync(new URL("tokens.css", dir), "utf8");
  const norm = (s) => s.split(",").map(Number).join(",");
  const curves = [...tokens.matchAll(/--ease-[\w-]+: cubic-bezier\(([^)]+)\)/g)].map((m) => norm(m[1]));
  // The one exemption: the loading screen's number tumble leaves on the designers' Figma ease-in.
  const tumble = ["0.42,0,1,1"];
  let found = 0;
  for (const { f, js } of scripts) {
    for (const [, curve] of js.matchAll(/\bease\w*\s*[:=]\s*\[([^\]]+)\]/gi)) {
      found++;
      assert.ok(curves.includes(norm(curve)) || (f.endsWith("LoadingLayer.jsx") && tumble.includes(norm(curve))), `${f}: [${curve}] is not a shared curve`);
    }
    // Rule B: the loading screen's glow is large, so its arrival may take up to 450ms.
    for (const [, s] of js.matchAll(/\bduration:\s*([\d.]+)/g)) assert.ok(s <= (f.endsWith("LoadingLayer.jsx") ? 0.45 : 0.3), `${f}: a ${s}s duration`);
  }
  assert.ok(found > 0, "found the scripts' curves");
});
