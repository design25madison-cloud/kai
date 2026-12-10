// Applying answers suggested from uploaded materials to the brief.
//
// The rule: a suggestion only lands where the person hasn't given their own answer. It fills an
// empty field, and it may replace an earlier suggestion nobody edited. Anything typed, edited or
// confirmed is never touched.
//
// state.sugg remembers what was suggested, by key ("f.name" for a text answer, "tone" for a list).
// A field counts as still suggested while its value equals that entry. "Confirm all" empties it.

// The sliders start in the middle, which counts as not answered yet.
const SLIDER_DEFAULT = { warmth: 50, energy: 50, serious: 50, detail: 50 };

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// No answer yet: nothing, only spaces, or an empty list or object. The brief's Core checks use it too.
export const blank = (v) => v == null || (typeof v === "string" ? !v.trim() : typeof v === "object" && !Object.keys(v).length);

const valueAt = (state, key) => (key.startsWith("f.") ? (state.f || {})[key.slice(2)] : state[key]);

// The keys whose current answer is a suggestion nobody has edited or confirmed.
export function suggestedKeys(state) {
  const sugg = state.sugg || {};
  return Object.keys(sugg).filter((key) => key !== "lookSl" && same(valueAt(state, key), sugg[key])); // lookSl rides with looks.
}

// fill is the partial state the server returns (see server/fill.js). Returns the state patch to
// apply and how many answers it sets.
export function applyFill(state, fill) {
  const before = state.sugg || {};
  const sugg = { ...before };
  const f = { ...state.f };
  const patch = {};
  let filled = 0;

  const isOpen = (key) => {
    const current = valueAt(state, key);
    // Projects saved before the detail slider have no detail value; missing counts as the middle.
    // A middle the person chose (slSet) is an answer, not an untouched slider.
    const untouchedSliders = key === "sl" && same({ ...SLIDER_DEFAULT, ...current }, SLIDER_DEFAULT) && !Object.values(state.slSet || {}).some(Boolean);
    return blank(current) || untouchedSliders || (key in before && same(current, before[key]));
  };
  const take = (key, value, write) => {
    if (!isOpen(key)) return;
    write(value);
    sugg[key] = value;
    filled++;
  };

  for (const [k, v] of Object.entries(fill.f || {})) take(`f.${k}`, v, (value) => (f[k] = value));
  // The look sliders are one answer kept in two places (the side picked, and where the slider sits),
  // so they are suggested together or not at all.
  const looksOpen = isOpen("looks") && isOpen("lookSl");
  for (const [k, v] of Object.entries(fill)) {
    if (k === "f") continue;
    if ((k === "looks" || k === "lookSl") && !looksOpen) continue;
    if (k === "lookSl") { patch.lookSl = sugg.lookSl = v; continue; } // Counted with looks.
    // The model may set only some sliders; the others stay in the middle.
    take(k, k === "sl" ? { ...SLIDER_DEFAULT, ...v } : v, (value) => (patch[k] = value));
  }

  // The sliders the fill set read as answered, even one it left in the middle.
  if (patch.sl) patch.slSet = { ...state.slSet, ...Object.fromEntries(Object.keys(fill.sl).map((k) => [k, true])) };
  patch.f = f;
  patch.sugg = sugg;
  return { patch, filled };
}
