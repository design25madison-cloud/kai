import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";

// The Motion rules in AGENTS.md that can be checked by reading the stylesheets.
const dir = new URL("../styles/", import.meta.url);
const motion = fs.readdirSync(dir).filter((f) => f.endsWith(".css")).flatMap((f) =>
  [...fs.readFileSync(new URL(f, dir), "utf8").matchAll(/^\s*(?:transition|animation):\s*([^;]+);/gm)].map((m) => ({ where: `${f}: ${m[0].trim()}`, value: m[1] })));

test("every transition and animation names a shared curve and runs under 300ms", () => {
  assert.ok(motion.length > 5, "found the stylesheets' transitions");
  for (const { where, value } of motion) {
    if (value.trim() === "none") continue;
    assert.match(value, /var\(--ease-(out|in-out|drawer)\)/, `${where} names no shared curve`);
    for (const [, n, unit] of value.matchAll(/(\d*\.?\d+)(ms|s)\b/g)) assert.ok(n * (unit === "s" ? 1000 : 1) <= 300, `${where} runs longer than 300ms`);
  }
});

test("the shared curves are defined", () => {
  const tokens = fs.readFileSync(new URL("tokens.css", dir), "utf8");
  for (const name of ["--ease-out", "--ease-in-out", "--ease-drawer"]) assert.match(tokens, new RegExp(`${name}: cubic-bezier\\(`));
});
