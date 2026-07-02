// ---------------------------------------------------------------------------
// MWC4 Line Art — configuration
// Palette, the three sections, the presets reused from the Turnaround build,
// and the LED dot-matrix font used for the marquee band.
// ---------------------------------------------------------------------------

// -------- Core palette -------------------------------------------------------
// The warm paper backdrop and the black ink used for every stroke. Tweak these
// two to re-key the whole illustration.
export const PALETTE = {
  paper: "#efdcc3", // warm paper background
  paperDeep: "#e6cfb0", // slightly deeper paper (floor shadow)
  ink: "#111014", // hand-drawn stroke black
  accentRed: "#f5254e", // Magic Wheelchair signature red (platform / button)
  purple: "#8b7cf0", // screen-panel + blob purple
  orange: "#f7a53b", // warm highlight blob
};

// The three app sections. Each names the chair area the camera focuses on and
// the blob colour that blooms around that control.
export const SECTIONS = [
  { id: "text", label: "Text", tag: "Marquee", blob: "#f5254e" },
  { id: "sound", label: "Sound", tag: "Audio", blob: "#f7a53b" },
  { id: "color", label: "Color", tag: "Glow", blob: "#8b7cf0" },
];

// -------- Text screen --------------------------------------------------------
export const TEXT_PRESETS = [
  { id: "voice", label: "The Voice", value: "I WANT YOU" },
  { id: "halloween", label: "Halloween", value: "HAPPY HALLOWEEN" },
  { id: "showtime", label: "Showtime", value: "ON AIR" },
  { id: "hype", label: "Hype", value: "LETS GO" },
];

// -------- Color screen -------------------------------------------------------
// Each theme drives the glow of the seat-back light strips, the LED text tint
// and the accent blob colour.
export const THEMES = [
  {
    id: "voice-classic",
    label: "The Voice",
    lightColor: "#f5254e",
    ledTextColor: "#fff3d6",
    ledGlowColor: "#ffd9df",
    blob: "#f5254e",
  },
  {
    id: "halloween",
    label: "Halloween",
    lightColor: "#f7861a",
    ledTextColor: "#fff3d6",
    ledGlowColor: "#ffcf82",
    blob: "#f7a53b",
  },
  {
    id: "grape",
    label: "Grape Pop",
    lightColor: "#8b7cf0",
    ledTextColor: "#fdf4ff",
    ledGlowColor: "#e2d7ff",
    blob: "#8b7cf0",
  },
  {
    id: "mint",
    label: "Mint",
    lightColor: "#33c9a6",
    ledTextColor: "#effffb",
    ledGlowColor: "#b8f5e6",
    blob: "#33c9a6",
  },
  {
    id: "sky",
    label: "Sky",
    lightColor: "#3aa7f0",
    ledTextColor: "#eef8ff",
    ledGlowColor: "#c1e6ff",
    blob: "#3aa7f0",
  },
];

// -------- Sound screen -------------------------------------------------------
export const SOUND_PRESETS = [
  {
    id: "spotlight",
    label: "Spotlight Pulse",
    note: "Punchy show intro motif",
    sequence: [
      { frequency: 220, duration: 0.22, type: "sawtooth", gain: 0.04 },
      { frequency: 330, duration: 0.18, type: "triangle", gain: 0.035 },
      { frequency: 440, duration: 0.3, type: "triangle", gain: 0.04 },
      { frequency: 330, duration: 0.2, type: "sawtooth", gain: 0.03 },
    ],
  },
  {
    id: "haunted",
    label: "Haunted Parade",
    note: "Slow spooky loop",
    sequence: [
      { frequency: 196, duration: 0.28, type: "triangle", gain: 0.035 },
      { frequency: 174.61, duration: 0.24, type: "triangle", gain: 0.032 },
      { frequency: 146.83, duration: 0.3, type: "sine", gain: 0.036 },
      { frequency: 174.61, duration: 0.22, type: "triangle", gain: 0.03 },
    ],
  },
  {
    id: "neon",
    label: "Neon Drive",
    note: "Bright synth glide",
    sequence: [
      { frequency: 261.63, duration: 0.18, type: "square", gain: 0.03 },
      { frequency: 329.63, duration: 0.18, type: "square", gain: 0.03 },
      { frequency: 392.0, duration: 0.18, type: "square", gain: 0.03 },
      { frequency: 523.25, duration: 0.26, type: "triangle", gain: 0.028 },
    ],
  },
];

// ---------------------------------------------------------------------------
// LED dot-matrix font — 5 wide x 7 tall, "1" = lit pixel.
// ---------------------------------------------------------------------------
export const LED_FONT = {
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
  D: ["11100", "10010", "10001", "10001", "10001", "10010", "11100"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01111", "10000", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  0: ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  1: ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  2: ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  3: ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  4: ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  5: ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  6: ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  7: ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  8: ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  9: ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  ".": ["00000", "00000", "00000", "00000", "00000", "00110", "00110"],
  ",": ["00000", "00000", "00000", "00000", "00000", "00110", "00100"],
  "'": ["00100", "00100", "00100", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "&": ["01100", "10010", "10010", "01100", "10101", "10010", "01101"],
  ":": ["00000", "00110", "00110", "00000", "00110", "00110", "00000"],
  "/": ["00001", "00001", "00010", "00100", "01000", "10000", "10000"],
  "*": ["00000", "10101", "01110", "11111", "01110", "10101", "00000"],
  "#": ["01010", "11111", "01010", "01010", "01010", "11111", "01010"],
  "@": ["01110", "10001", "10111", "10101", "10111", "10000", "01110"],
};
