// Loads brand fonts from Google Fonts the first time a direction uses them. Bundling all ~50
// archetype fonts would slow the first page load, so only these few ship with the app.
const BUNDLED = new Set(["Geist", "KoHo", "Anta", "Archivo", "Archivo Black", "Barlow", "Chakra Petch", "IBM Plex Sans", "Oxanium", "Work Sans"]);

// Weights to request. Google Fonts rejects a request that asks for a weight a family doesn't
// have, so single-weight families ask for none and a few have their own list.
const WEIGHTS = {
  "Young Serif": null, "Libre Caslon Display": null, "Anton": null, "Alfa Slab One": null, "DM Serif Display": null,
  "Bagel Fat One": null, "Lilita One": null,
  "Space Mono": "400;700", "Lato": "400;700",
};
const DEFAULT_WEIGHTS = "400;500;600;700";

// The serif faces among the archetypes' fonts; every other one is a sans (or mono).
export const SERIFS = new Set(["Alfa Slab One", "Bodoni Moda", "Cormorant", "Cormorant Garamond", "DM Serif Display", "EB Garamond", "Fraunces", "Libre Caslon Display", "Newsreader", "Playfair Display", "Source Serif 4", "Young Serif"]);

const loaded = new Set();
// Families asked for whose files aren't in yet, each with the promise that settles when they are
// (or when they failed: text then shows in its fallback, as it would anyway).
const pending = new Map();

// Settles once every family here can be drawn; null when they all already can, so a caller with
// nothing to wait for carries on at once (Regenerate holds its swap for this).
export function fontsReady(families) {
  if (typeof document === "undefined") return null;
  ensureFonts(families);
  const waits = families.map((family) => pending.get(family)).filter(Boolean);
  return waits.length ? Promise.all(waits) : null;
}

export function ensureFonts(families) {
  if (typeof document === "undefined") return;
  families.forEach((family) => {
    if (!family || BUNDLED.has(family) || loaded.has(family)) return;
    loaded.add(family);
    const weights = family in WEIGHTS ? WEIGHTS[family] : DEFAULT_WEIGHTS;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, "+")}${weights ? `:wght@${weights}` : ""}&display=swap`;
    link.dataset.brandFont = family;
    // The stylesheet alone downloads no font until text uses it, so an option opened later would
    // flash its fallback. Fetch the files once the stylesheet is in, after the first paint.
    pending.set(family, new Promise((settle) => {
      const done = () => { pending.delete(family); settle(); };
      link.onload = () => Promise.all((weights || "400").split(";").map((w) => document.fonts?.load(`${w} 1em "${family}"`))).then(done, done);
      link.onerror = done;
    }));
    document.head.appendChild(link);
  });
}
