import { test } from "node:test";
import assert from "node:assert/strict";
import { loadingPercent, LOADING_CAP } from "./loading.js";

test("the loading percentage climbs but never claims more than the cap until the work is done", () => {
  const at = (elapsed, extra) => loadingPercent({ elapsed, tau: 10000, ...extra });
  assert.equal(at(0), 0);
  assert.ok(at(5000) < at(10000) && at(10000) < at(30000), "it keeps climbing");
  assert.equal(at(10 * 60 * 1000), LOADING_CAP, "a very long wait holds at the cap");
  assert.equal(at(0, { floor: 55 }), 55, "a stage the work reached is the least it shows");
  assert.equal(at(0, { floor: 99 }), LOADING_CAP, "even a stage can't pass the cap");
  assert.equal(at(0, { done: true }), 100, "100% only once it's finished");
});
