import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";

// Vite replaces import.meta.env.DEV with false in a production build and drops what it guards, so a
// control written exactly this way cannot reach the deployed app.
test("the brief's dev fill button exists only behind the dev-server flag", () => {
  const screens = new URL("../screens/", import.meta.url);
  const uses = fs.readdirSync(screens).flatMap((f) => [...fs.readFileSync(new URL(f, screens), "utf8").matchAll(/.*\n.*dev-fill/g)].map((m) => m[0]));
  assert.equal(uses.length, 1);
  assert.match(uses[0], /\{import\.meta\.env\.DEV && \(\n\s*<button className="onboard-btn-back dev-fill$/);
});
