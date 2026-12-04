import assert from "node:assert/strict";
import { test } from "node:test";
import { cachedImage, freeLicense, https, isSearching, searchedImage, splitLabel, subscribe, unsplashLimited } from "./imageSearch.js";

test("only freely licensed Commons files get through", () => {
  const free = ["Public domain", "PD-self", "CC0", "CC0 1.0", "CC BY 4.0", "CC-BY-4.0", "CC BY-SA 3.0", "CC BY-SA 3.0 de", "cc-by-sa-3.0-migrated"];
  const refused = [
    "CC BY-NC 4.0", "CC BY-ND 4.0", "CC BY-NC-SA 2.0", "CC BY-NC-ND 3.0", "Non-free", "GFDL", "",
    // Spelled out: these used to slip past the "nc"/"nd" check.
    "CC BY Non Commercial", "CC BY 4.0 (no commercial use)", "CC BY No-Derivatives 4.0",
  ];
  for (const l of free) assert.equal(freeLicense(l), true, l);
  for (const l of refused) assert.equal(freeLicense(l), false, l);
});

test("links are kept only when they are https", () => {
  assert.equal(https("https://commons.wikimedia.org/wiki/File:X.jpg"), "https://commons.wikimedia.org/wiki/File:X.jpg");
  assert.equal(https("http://creativecommons.org/licenses/by-sa/3.0/"), "https://creativecommons.org/licenses/by-sa/3.0/"); // License links stay links.
  for (const url of ["javascript:alert(1)", " javascript:alert(1)", "data:text/html,x", "http://example.org/licenses/by/4.0", "http://creativecommons.org.evil.example/x", "//evil.example", "", undefined, null, 42]) {
    assert.equal(https(url), "", String(url));
  }
});

test("a label names its search term and which usable result to show", () => {
  assert.deepEqual(splitLabel("misty pine forest"), ["misty pine forest", 1]);
  assert.deepEqual(splitLabel("misty pine forest · 2"), ["misty pine forest", 2]);
  assert.deepEqual(splitLabel("Forest canopy"), ["Forest canopy", 1]);
  assert.deepEqual(splitLabel("a · b"), ["a · b", 1]);
});

test("the labels of one term share one search and each take the next usable photo; past the last, none", async () => {
  const photo = (id, width = 3000, extra = {}) => ({ id, width, height: 2000, urls: { regular: id }, user: { name: "x", links: { html: "https://unsplash.com/@x" } }, links: { html: "https://unsplash.com/p", download_location: "https://api.unsplash.com/d" }, ...extra });
  const results = [photo("small", 1200), photo("one"), photo("paid", 3000, { premium: true }), photo("two")];
  const calls = [];
  globalThis.window = {};
  globalThis.fetch = async (url) => {
    calls.push(url);
    return url.startsWith("/api/unsplash") ? { ok: true, status: 200, json: async () => ({ results }) } : { ok: true, status: 200, json: async () => ({}) };
  };
  try {
    const labels = ["mossy stone", "mossy stone · 2", "mossy stone · 3"];
    const done = new Promise((resolve) => { const off = subscribe(() => { if (!isSearching()) { off(); resolve(); } }); });
    labels.forEach((l) => searchedImage(l));
    await done;
    assert.deepEqual(labels.map((l) => cachedImage(l) && cachedImage(l).id), ["one", "two", null]);
    assert.equal(calls.filter((u) => u.startsWith("/api/unsplash")).length, 1);
    assert.match(calls[0], /query=mossy%20stone&per_page=10&/);
  } finally {
    delete globalThis.window;
    delete globalThis.fetch;
  }
});

test("Unsplash over its limit or down: Commons stands in for an hour, isn't kept by a project, and Unsplash is asked again", async () => {
  const commons = { query: { pages: { 1: { index: 1, imageinfo: [{ mime: "image/jpeg", width: 2000, thumburl: "https://upload.wikimedia.org/c.jpg", descriptionurl: "https://commons.wikimedia.org/wiki/File:C.jpg", extmetadata: { LicenseShortName: { value: "CC0" }, Artist: { value: "A" } } }] } } } };
  let status = 429;
  const calls = [];
  globalThis.window = {};
  globalThis.DOMParser = class { parseFromString(html) { return { body: { textContent: html } }; } };
  globalThis.fetch = async (url) => {
    calls.push(url);
    if (!url.startsWith("/api/unsplash")) return { ok: true, status: 200, json: async () => commons };
    if (status === "down") throw new TypeError("Failed to fetch");
    return { ok: status === 200, status, json: async () => ({ results: [] }) };
  };
  const settle = () => new Promise((resolve) => { const off = subscribe(() => { if (!isSearching()) { off(); resolve(); } }); });
  const realNow = Date.now;
  try {
    for (const [s, label] of [[429, "harbor fog"], [503, "salt marsh"], ["down", "slate roof"]]) {
      status = s;
      const done = settle();
      searchedImage(label);
      await done;
      assert.equal(searchedImage(label).source, "Wikimedia Commons", `${s}: Commons shows meanwhile`);
      assert.equal(cachedImage(label), null, `${s}: a project doesn't keep it`);
    }
    assert.equal(calls.filter((u) => u.startsWith("/api/unsplash")).length, 3, "a 429 doesn't stop asking Unsplash");
    assert.equal(unsplashLimited(), true, "a 429 is what the screen's notice reads");
    // An hour on, the label is searched again.
    status = 200;
    Date.now = () => realNow() + 61 * 60 * 1000;
    const done = settle();
    searchedImage("harbor fog");
    await done;
    assert.equal(calls.filter((u) => u.startsWith("/api/unsplash")).length, 4);
  } finally {
    Date.now = realNow;
    delete globalThis.window;
    delete globalThis.fetch;
    delete globalThis.DOMParser;
  }
});
