// ---------------------------------------------------------------------------
// 2D Line-Art MWC4 — configuration
// Toy-minimalist controls: a few text presets, a handful of bold light colours
// and one playful music motif. Kept intentionally small.
// ---------------------------------------------------------------------------

export const PALETTE = {
  paper: "#f3e2c7",
  ink: "#141118",
  red: "#ff315e",
  purple: "#8f7cff",
  orange: "#f59b25",
};

// The three annotation controls, in the order they read around the chair.
export const TABS = [
  { id: "lights", label: "Lights", accent: "#8f7cff" },
  { id: "music", label: "Music", accent: "#f59b25" },
  { id: "text", label: "Text", accent: "#ff315e" },
];

export const TEXT_PRESETS = [
  "I WANT YOU",
  "MAGIC WHEELCHAIR",
  "ON AIR",
  "LET'S GO",
  "HELLO!",
];

// Bold, friendly light colours for the glow layer.
export const LIGHT_SWATCHES = [
  { name: "Ruby", color: "#ff315e" },
  { name: "Grape", color: "#8f7cff" },
  { name: "Tangerine", color: "#f59b25" },
  { name: "Mint", color: "#2fd0a6" },
  { name: "Sky", color: "#39a7f0" },
  { name: "Bubblegum", color: "#ff7bc6" },
];

// A single cheerful motif — press play and notes puff out of the pod.
export const MUSIC_SEQUENCE = [
  { frequency: 261.63, duration: 0.18, type: "triangle", gain: 0.05 },
  { frequency: 329.63, duration: 0.18, type: "triangle", gain: 0.045 },
  { frequency: 392.0, duration: 0.2, type: "sine", gain: 0.05 },
  { frequency: 523.25, duration: 0.26, type: "triangle", gain: 0.04 },
  { frequency: 392.0, duration: 0.18, type: "sine", gain: 0.04 },
];
