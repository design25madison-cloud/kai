// The Voice step's suggested tone words, by who the industry mostly sells to. Only the words on screen
// change: what a pick stores stays the same. A missing, "other" or unknown industry gets the neutral set.
import { ARCHETYPES, TONE_CHIPS } from "./archetypes.js";
import { INDUSTRY_BY_ID } from "./layers.js";

// Who each industry in INDUSTRIES (layers.js) mostly sells to.
export const KIND = {
  construction: "both", manufacturing: "organisations", logistics: "organisations", finance: "both",
  healthcare: "both", energy: "both", legal: "both", software: "organisations", retail: "people",
  food: "people", education: "both", government: "both", agriculture: "organisations", media: "people",
};

// For designers: every set has the same keys. tone is the suggested tone words, which must stay words the
// generator scores (a TONE_CHIPS key or an archetype attribute in archetypes.js). The test checks both.
export const COPY = {
  organisations: {
    tone: ["Precise", "Practical", "Calm", "Bold", "Minimal", "Inventive", "Warm", "Sturdy", "Industrial"],
  },
  people: {
    tone: ["Warm", "Playful", "Welcoming", "Honest", "Fresh", "Bold", "Calm", "Indulgent", "Expressive"],
  },
  // Also the neutral set, for no industry or one not listed.
  both: {
    tone: ["Warm", "Calm", "Welcoming", "Honest", "Precise", "Bold", "Playful", "Minimal", "Sturdy"],
  },
};

// The archetypes a tone word scores for, by the same rule as score() in generate.js.
const fits = (w) => ARCHETYPES.filter((a) => (TONE_CHIPS[w] || []).includes(a.id) || a.attributes.some((x) => x.toLowerCase() === w.toLowerCase())).map((a) => a.id);

// The wording set for an industry id. Tone words that suit the industry's usual archetypes come first.
export function briefCopy(industry) {
  const set = COPY[Object.hasOwn(KIND, industry) ? KIND[industry] : "both"];
  const typical = Object.hasOwn(INDUSTRY_BY_ID, industry) ? INDUSTRY_BY_ID[industry].typical : [];
  const hits = (w) => fits(w).filter((id) => typical.includes(id)).length;
  return { ...set, tone: set.tone.slice().sort((a, b) => hits(b) - hits(a)) };
}
