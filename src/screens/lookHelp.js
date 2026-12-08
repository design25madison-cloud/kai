// Content for the look-and-feel help modals (Figma: KAI Branding Tool, "* modal" frames).
// Each modal shows six example images in a fixed three-column mosaic. Tiles are listed
// column by column, top to bottom: [c1 top, c1 bottom, c2 top, c2 bottom, c3 top, c3 bottom].
// Crop numbers are the image box from Figma, in px relative to its tile, so they can be
// checked against the design; LookHelpModal turns them into percentages so the mosaic scales.
//   [left, top, width, height, fit?, background?]   fit defaults to "cover"

const imgs = import.meta.glob("../assets/look-help/*.jpg", { eager: true, import: "default" });
const src = (name) => imgs[`../assets/look-help/${name}.jpg`];
// Fetches every example photo ahead of time, so a help modal opens with its pictures already there.
export const preloadLookHelp = () => Object.values(imgs).forEach((url) => { new Image().src = url; });

// Tile sizes in the Figma mosaic (px). Column 1 splits evenly; columns 2 and 3 have one fixed tile.
export const TILE_SIZES = [
  [260, 219.5], [260, 219.5],
  [259, 145], [259, 294],
  [260, 312], [260, 127],
];

const tiles = (prefix, crops) => crops.map((c, i) => ({
  src: src(`${prefix}-${i + 1}`),
  box: c.slice(0, 4),
  fit: c[4] || "cover",
  bg: c[5],
}));

export const LOOK_HELP = {
  Warm: {
    title: "Warm Branding",
    body: "Warm branding uses colors, type and imagery that feel human, inviting and approachable, like earthy reds, ambers and creams, and natural textures, instead of cool, clinical or techy.",
    tiles: tiles("warm", [
      [-11, -57, 282, 352], [-19, -82.5, 279, 349],
      [-11, -128, 271, 406], [0, -25, 260, 389],
      [-45, -17, 305, 381], [-12, -27, 272, 182],
    ]),
  },
  Cool: {
    title: "Cool Branding",
    body: "Cool branding uses colors, type and imagery that feel calm, precise and modern, like blues, slate greys and crisp whites, clean geometric sans fonts, and sleek, minimal visuals, that can come off more tech-forward or modern.",
    tiles: tiles("cool", [
      // c1 bottom: Figma crops the fill inside its box (h 59.96%, top 26.42%); flattened here.
      [-11, -57, 282, 352], [-17.88, -7.25, 309, 232.05, "fill"],
      [-6, -124, 265, 398, "contain"], [0, -25, 260, 389],
      [0, -29, 273, 341], [0, -100, 262, 327],
    ]),
  },
  Serif: {
    title: "Serif Fonts",
    body: "Serif fonts are fonts with small strokes (serifs) at the ends of letters, which feel classic, trustworthy and editorial, like Times New Romans or Garamond.",
    tiles: tiles("serif", [
      [0, 0, 277, 220], [-10, -65.5, 279, 349],
      [-29, -42, 318, 228], [-7, -41, 274, 376],
      [0, -7, 260, 325], [0, -27, 272, 182],
    ]),
  },
  "Sans Serif": {
    title: "Sans Serif Fonts",
    body: "Sans serif fonts are fonts without strokes at the end of each letter, which feel clean, modern and direct, like Helvetica or Inter. This is the style especially used for body font for its clean and readable nature.",
    tiles: tiles("sans", [
      [-15, -5, 290, 230], [-10, -29.5, 279, 349],
      // c2 bottom: the fill overflows a box that starts 60px down; the box clips its top edge.
      [0, -21, 259, 185], [11, 60, 267, 243, { clip: [0, -31.34, 112.56, 123.46] }, "#eeeee6"],
      [0, -7, 260, 325, "contain", "#fff"], [0, -23, 260, 173, "contain"],
    ]),
  },
  Minimalist: {
    title: "Minimalist Branding",
    body: "A pared-back look with lots of white space, few colors and simple type, so that every element earns its place. Often more sleek with less visual assets with a focus on hierarchy.",
    tiles: tiles("minimal", [
      [-11, -2, 281, 224], [-10, -65.5, 279, 349],
      [-29, -39, 318, 228], [-7, -41, 274, 376],
      [0, -7, 260, 325], [0, -27, 272, 182],
    ]),
  },
  Maximalist: {
    title: "Maximalist Branding",
    body: "A bold, layered look with rich color, mixed type and lots of visual assets, so the brand feels full of personality. It's often more expressive, with pattern, texture and dense imagery, and focuses on personality.",
    tiles: tiles("maximal", [
      [-15, -5, 290, 230], [-10, -29.5, 279, 349],
      [0, -21, 259, 185], [-6, -20, 265, 333],
      [0, -7, 260, 325], [0, -23, 260, 173],
    ]),
  },
  Soft: {
    title: "Soft Designs",
    body: "Rounded shapes, gentle curves and smooth edges that feel friendly, calm and approachable. It often uses muted colors, organic forms and rounded type to feel welcoming rather than sharp.",
    tiles: tiles("soft", [
      [-11, -2, 281, 224], [-10, -65.5, 279, 349],
      [-11, -29, 282, 202], [-7, -41, 274, 376],
      [0, -7, 260, 325], [0, -27, 272, 182],
    ]),
  },
  Geometric: {
    title: "Geometric Branding",
    body: "Clean, precise shapes built from circles, squares and straight lines that feel structured, modern and confident. It often uses crisp edges, grids and geometric type to feel ordered and intentional.",
    tiles: tiles("geometric", [
      [-15, -5, 290, 230], [-10, -29.5, 279, 349],
      // c2 top: fill sits inside its box at h 78.75%, top 11.11%; flattened here.
      [0.05, -0.45, 259, 145.69, "fill"], [-6, -20, 265, 333],
      [0, -7, 260, 325], [0, -23, 260, 173],
    ]),
  },
};

// Voice step "?" modals (Figma "* Tone" frames): four example lines instead of images.
// Keyed "voice:<word>" because Warm also appears on the Branding step with a different meaning.
const VOICE_HELP = {
  Warm: ["Warm Tone", "Friendly, personal and conversational, so the brand sounds like a person who’s glad you’re here.",
    ["Hey there, welcome in!", "We saved you a seat.", "Questions? We’re always happy to chat.", "Your order’s on its way. You’re going to love it!"]],
  Professional: ["Professional Tone", "Clear, polished and confident, so the brand sounds credible, capable and focused on results.",
    ["Welcome to your dashboard.", "Your account has been created successfully.", "Contact our team for further assistance.", "Your order has shipped and will arrive within 3–5 days."]],
  Calm: ["Calm Tone", "Steady, gentle and reassuring, so the brand feels like a deep breath.",
    ["Take your time. We’ll be here.", "Everything’s taken care of.", "Settle in and explore at your own pace.", "Your order is on its way."]],
  Energetic: ["Energetic Tone", "Upbeat, bold and fast-moving, so the brand feels exciting and full of momentum.",
    ["Let’s go! Your adventure starts now.", "Big news: it’s finally here!", "Don’t wait, jump right in!", "Your order’s on the move!"]],
  Playful: ["Playful Tone", "Witty, lighthearted and a little cheeky, so the brand feels fun to be around.",
    ["Well, hello there.", "Oops! That page wandered off.", "Snack break? We won’t tell.", "Your order’s packed and doing a happy dance."]],
  Serious: ["Serious Tone", "Direct, measured and grounded, so the brand feels trustworthy and weighty.",
    ["Your security is our priority.", "This page could not be found.", "Review the details below before continuing.", "Your order has been confirmed."]],
  Comprehensive: ["Comprehensive Tone", "Detailed, thorough and informative, so the brand feels expert and leaves nothing out.",
    ["Here’s everything you need to know before you get started, from setup to billing.", "This plan includes 24/7 support, unlimited storage and advanced analytics.",
     "Shipping takes 3–5 business days, and you’ll get tracking updates by email.", "Read our full guide for step-by-step instructions and tips."]],
  Simple: ["Simple Tone", "Short, clear and easy to scan, so the brand feels effortless.",
    ["Get started in one click.", "Everything you need. Nothing you don’t.", "Ships in 3–5 days.", "Sign up. Start creating."]],
};
for (const [word, [title, body, examples]] of Object.entries(VOICE_HELP)) LOOK_HELP[`voice:${word}`] = { title, body, examples };
