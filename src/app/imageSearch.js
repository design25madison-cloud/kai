// Finds a reference photo for an image label ("Forest canopy", "Server aisle"…).
//
// Order: Unsplash first (through the dev server, which holds the key). Wikimedia Commons is only
// used when Unsplash has no result that clears the quality bar below, or there's no key.
// Results are cached in this browser for a week, because Unsplash demo keys allow only 50
// searches an hour. A label with no result is retried after a day. The hosted server also
// remembers each search for a week and shares it between everyone (server/app.js).
//
// Rules from the two sources' terms (see "Image sourcing" in docs/archetypes.md):
// - Unsplash photos are shown from the URLs Unsplash returns, never downloaded and re-hosted.
// - Every photo is credited with links to the photographer and source.
// - Commons: only freely licensed files. Anything non-commercial or no-derivatives is skipped.

const CACHE_KEY = "kai.images.v2"; // v2: Unsplash-first with a quality bar
const WEEK = 7 * 24 * 3600 * 1000;
const DAY = 24 * 3600 * 1000;
const HOUR = 3600 * 1000;
const APP = "kai"; // Unsplash asks for the application's name (as registered with them) on every link back.

const MIN_SHORT_EDGE_UNSPLASH = 1600; // px
const MIN_WIDTH_COMMONS = 1600; // px, for the fallback
const utm = (url) => `${url}${url.includes("?") ? "&" : "?"}utm_source=${APP}&utm_medium=referral`;
// Links come from Unsplash and Commons data, so anything else (javascript:, data:…) is dropped.
// Commons often gives license links as http://creativecommons.org; those are upgraded, since
// CC licenses ask for a link to the license.
export const https = (url) => {
  const u = typeof url === "string" ? url.replace(/^http:\/\/creativecommons\.org\//i, "https://creativecommons.org/") : "";
  return /^https:\/\//i.test(u) ? u : "";
};

function readCache() {
  try {
    const cache = JSON.parse(localStorage.getItem(CACHE_KEY)) || {};
    // Entries saved before links were checked may hold any URL.
    Object.values(cache).forEach(({ image }) => {
      if (image) ["authorUrl", "licenseUrl", "page", "sourceUrl"].forEach((k) => { image[k] = https(image[k]); });
    });
    return cache;
  } catch {
    return {};
  }
}
function writeCache(cache) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Storage full or blocked: results just won't survive a reload.
  }
}

let unsplashOff = false; // Set when there's no key (or it's rejected), so we stop asking. Over the limit (429) is only for now.

// A label can ask for a later result of its search: "misty pine forest · 2" is the 2nd usable photo
// for "misty pine forest". Returns [search term, result number].
export function splitLabel(label) {
  const m = /^(.*) · (\d+)$/.exec(label);
  return m ? [m[1], Number(m[2])] : [label, 1];
}

// Labels of one term are looked up together, so they share one request ("term", "term · 2"…).
const inflight = new Map();
function once(url, get) {
  if (!inflight.has(url)) inflight.set(url, get(url).finally(() => inflight.delete(url)));
  return inflight.get(url);
}

// When Unsplash last said the hourly limit was used up, so the screen can say why photos are stand-ins.
let limitedAt = 0;
export const unsplashLimited = () => Date.now() - limitedAt < HOUR;

async function fromUnsplash(label) {
  if (unsplashOff) return null;
  const [term, n] = splitLabel(label);
  // 10 for every label of a term, so they share one request and one server cache row.
  const results = await once(`/api/unsplash/search/photos?query=${encodeURIComponent(term)}&per_page=10&content_filter=high`, async (url) => {
    const res = await fetch(url);
    limitedAt = res.status === 429 ? Date.now() : res.ok ? 0 : limitedAt;
    if (res.status === 401) {
      unsplashOff = true;
      return null;
    }
    return res.ok ? (await res.json()).results || [] : null;
  });
  if (!results && !unsplashOff) throw new Error("Unsplash didn't answer"); // Over its limit or down: searched again within the hour.
  // Quality bar: big enough to use full-bleed, and not an Unsplash+ (paid) photo. Fewer than n is a miss, not a repeat.
  const p = (results || []).filter((r) => !r.premium && !r.plus && Math.min(r.width, r.height) >= MIN_SHORT_EDGE_UNSPLASH)[n - 1];
  if (!p) return null;
  return {
    source: "Unsplash",
    id: p.id,
    src: p.urls.regular,
    author: p.user.name,
    authorUrl: https(utm(p.user.links.html)),
    license: "Unsplash License",
    licenseUrl: utm("https://unsplash.com/license"),
    page: https(utm(p.links.html)),
    sourceUrl: utm("https://unsplash.com"),
    // Unsplash requires a call to this when the photo is actually used. See markUsed().
    download: p.links.download_location.replace("https://api.unsplash.com", "/api/unsplash"),
  };
}

const FREE = /^(public domain|pd|cc0|cc[- ]by(-sa)?([- ][\d.]+)?)/i;
// shortcut: "nc"/"nd" anywhere also refuses free names like "PD-Finland", fine while a refusal only costs one photo.
const RESTRICTED = /nc|nd|commercial|deriv/i;
export const freeLicense = (license) => FREE.test(license) && !RESTRICTED.test(license);
// DOMParser documents are inert: no scripts, no image loads, no event handlers.
const stripHtml = (html) => new DOMParser().parseFromString(html || "", "text/html").body.textContent.trim().replace(/\s+/g, " ");

async function fromCommons(label) {
  const [term, n] = splitLabel(label);
  const params = new URLSearchParams({
    action: "query", format: "json", origin: "*",
    generator: "search", gsrsearch: `${term} filetype:bitmap`, gsrnamespace: "6", gsrlimit: "10",
    prop: "imageinfo", iiprop: "url|extmetadata|mime|size", iiurlwidth: "1200",
    iiextmetadatafilter: "LicenseShortName|LicenseUrl|Artist|NonFree",
  });
  const pages = await once(`https://commons.wikimedia.org/w/api.php?${params}`, async (url) => {
    const res = await fetch(url);
    return res.ok ? Object.values((await res.json()).query?.pages || {}).sort((a, b) => a.index - b.index) : [];
  });
  const usable = pages.filter((page) => {
    const info = page.imageinfo?.[0];
    const meta = info?.extmetadata || {};
    if (!info || !/^image\/(jpeg|png)$/.test(info.mime)) return false;
    if ((info.width || 0) < MIN_WIDTH_COMMONS) return false; // Too small to hold up in a moodboard
    return !meta.NonFree?.value && freeLicense(meta.LicenseShortName?.value || "");
  });
  const info = usable[n - 1]?.imageinfo[0];
  if (!info) return null;
  const meta = info.extmetadata || {};
  return {
    source: "Wikimedia Commons",
    src: info.thumburl || info.url,
    author: stripHtml(meta.Artist?.value) || "Unknown author",
    license: meta.LicenseShortName.value,
    licenseUrl: https(meta.LicenseUrl?.value),
    page: https(info.descriptionurl),
  };
}

// ---------- The store screens read from ----------

const cache = readCache();
const pending = new Set();
const listeners = new Set();
const used = new Set();

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Misses, and results found while Unsplash was unavailable (no key yet), only keep for a day,
// so adding a key soon brings in Unsplash photos. A lookup Unsplash didn't answer (over its limit, down) keeps an hour.
function fresh(entry) {
  if (!entry) return false;
  return Date.now() - entry.t < (entry.failed ? HOUR : entry.image && entry.unsplash ? WEEK : DAY);
}

// Photos an open project stored with its directions, by label, so it keeps the same picture and
// credit after a search would find another (BrandApp.generated()). One that fails to load is
// searched for again instead.
let pinned = null;
const broken = new Set();
export function pinImages(map) {
  pinned = map || null;
}
// The usable photo an open project stored for a label, or null. Undefined when no stored project is open.
export const pinnedImage = (label) => (pinned ? (pinned[label] && !broken.has(pinned[label].src) ? pinned[label] : null) : undefined);
export function brokenImage(src) {
  if (broken.has(src)) return;
  broken.add(src);
  listeners.forEach((fn) => fn());
}

// The photo a search already found for a label, without starting one. Not one found while Unsplash
// didn't answer: a project mustn't keep that one, so it's searched again later.
export const cachedImage = (label) => (cache[label] && !cache[label].failed && cache[label].image) || null;

// Returns the cached photo for a label, or null while it's being looked up (or if none exists).
// A miss starts a lookup; subscribers hear when it lands.
export function searchedImage(label) {
  const pin = pinnedImage(label);
  if (pin) return pin;
  const entry = cache[label];
  if (fresh(entry)) return entry.image;
  if (!pending.has(label) && typeof window !== "undefined") {
    pending.add(label);
    let failed = false;
    Promise.resolve()
      .then(() => fromUnsplash(label))
      .catch(() => { failed = true; return null; })
      .then((image) => image || fromCommons(label).catch(() => null))
      .then((image) => {
        cache[label] = { image: image || null, t: Date.now(), unsplash: !unsplashOff && !failed, ...(failed ? { failed } : {}) };
        writeCache(cache);
        pending.delete(label);
        listeners.forEach((fn) => fn());
      });
  }
  return entry ? entry.image : null;
}

export function isSearching() {
  return pending.size > 0;
}

// Tells Unsplash a photo was used, once per photo per visit. Their API terms require this
// whenever someone picks or exports a photo.
export function markUsed(image) {
  if (!image || image.source !== "Unsplash" || !image.download || used.has(image.id)) return;
  used.add(image.id);
  fetch(image.download).catch(() => used.delete(image.id));
}
