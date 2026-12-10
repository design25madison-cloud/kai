import assert from "node:assert/strict";
import { test } from "node:test";
import { clampWidth, parseStoredWidth } from "./panelWidth.js";

test("a panel's width stays between its minimum and what the page can spare", () => {
  assert.equal(clampWidth(380, 1600, 320, 380), 380);
  assert.equal(clampWidth(100, 1600, 320, 380), 320, "not narrower than its minimum");
  assert.equal(clampWidth(2000, 1440, 320, 380), 540, "the page keeps 900px");
  assert.equal(clampWidth(2000, 2560, 320, 380), 640, "and on a wide window the panel stops at 640px");
  assert.equal(clampWidth(500, 1100, 320, 380), 380, "a narrow window still allows the width it always had");
});

test("a stored width that isn't a usable number falls back", () => {
  assert.deepEqual([null, "", "abc", "-4", "412"].map((raw) => parseStoredWidth(raw, 380)), [380, 380, 380, 380, 412]);
});
