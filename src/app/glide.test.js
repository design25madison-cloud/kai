import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { cubicBezier, expandMotion, glideMs } from "./glide.js";

test("a glide takes 300ms, more the farther it goes, up to 550ms", () => {
  assert.equal(glideMs(0), 300);
  assert.equal(glideMs(-500), 450);
  assert.equal(glideMs(585), 475.5);
  assert.equal(glideMs(5000), 550);
});

test("a short region unfolds at the app's pace, a tall one gets more time on the gentler curve", () => {
  assert.deepEqual(expandMotion(240), { ms: 220, ease: "--ease-out" });
  assert.deepEqual(expandMotion(450), { ms: 325, ease: "--ease-drawer" });
  assert.deepEqual(expandMotion(3000), { ms: 450, ease: "--ease-drawer" });
});

test("the drawer curve from tokens.css starts at 0, ends at 1 and only rises", () => {
  const tokens = fs.readFileSync(new URL("../styles/tokens.css", import.meta.url), "utf8");
  const ease = cubicBezier(/--ease-drawer: ([^;]+);/.exec(tokens)[1]);
  assert.equal(ease(0), 0);
  assert.equal(ease(1), 1);
  const steps = Array.from({ length: 21 }, (_, k) => ease(k / 20));
  steps.slice(1).forEach((v, k) => assert.ok(v >= steps[k], "rises"));
  assert.ok(ease(0.1) > 0.1, "front-loaded");
  assert.equal(cubicBezier("ease")(0.3), 0.3, "anything but a cubic-bezier is linear");
});
