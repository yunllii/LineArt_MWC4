# MWC4 2D Line Art — Tweaks

A flat, hand-drawn experiment: the SVG chair is the hero and the controls are
gentle, toy-like annotations pinned to it. Everything lives in a resizable
iPhone-17 frame.

## Layer map (which SVG group is what)

File: [index.html](index.html) — the artwork is an inline, layered SVG rebuilt
from `MW4.svg` (the exported file was flat, so paths were regrouped by role):

| Group id | Role | Notes |
| --- | --- | --- |
| `#bottomRed` | Bottom_Red | red platform disc (stable base) |
| `#chairArt` → `#chair` | Chair | black line art; wobbles under the cursor |
| `#chairArt` → `#lights` | Lights | purple glow shapes, recoloured live via `--light` |
| `#buttonRed` | Button_Red | red pod button |
| `#textFrame` → `#band` + `#marqueeText` | Text | the LED band + editable message |
| `#pointers` | *_Pointer | orange leaders — **hidden** (`display:none`); controls moved to the bottom nav |

- The marquee rides the `#marqueeCurve` path (in `<defs>`) via `<textPath>`, so
  the message wraps along the front rim of the band in 3D. Reshape that path's
  `d` to change the curve; the `<text id="marqueeText">` carries the font.
- The music pod (note emitter) is the `pod` anchor in `ANCHORS`.

## Line morph physics

File: [src/app.js](src/app.js)

Each `#chair` path is sampled into points (`buildStrands`); every point is a
tiny mass-spring. The cursor repels nearby points, morphing the drawing, and a
spring pulls each point back to its original position — so releasing snaps the
chair back to the exact artwork (`physicsStep` / `redraw`).

- `PHYSICS.radius` — cursor influence radius (SVG units); bigger = wider push.
- `PHYSICS.strength` — how hard lines are shoved away at the cursor.
- `PHYSICS.spring` — pull back toward the original shape (higher = snappier return).
- `PHYSICS.damping` — velocity damping (lower = more jelly/bounce, settles faster).
- `PHYSICS.maxDisp` — clamp so lines never fly off.
- `PHYSICS.sample` — point spacing when sampling the paths (smaller = smoother
  curves + heavier; larger = faceted + lighter).
- `ANCHORS.pod` — the SVG point music notes puff out of.
- Controls live in a hand-drawn bottom nav (`.navbar` / `.navitem` in
  [styles.css](styles.css)); tapping an item raises its soft-glass popover just
  above the bar.

## Content

File: [src/config.js](src/config.js)

- `TEXT_PRESETS` — quick marquee messages.
- `LIGHT_SWATCHES` — the bold, friendly glow colours (name + hex).
- `MUSIC_SEQUENCE` — the single cheerful motif that plays / emits notes.
- `PALETTE` / `TABS` — accent colours (red / purple / orange).

## Look & frame

File: [styles.css](styles.css)

- `--paper`, `--ink`, `--red`, `--purple`, `--orange` — core palette.
- `--light` — the live glow colour (set by the Lights control).
- `--glass` / `--glass-line` — soft-glassmorphism surface + hairline.
- `.phone { --ph-h }` — phone height; width is locked to the 9 : 19.5 ratio.
  Drag the round handle (bottom-right) to resize; `initResize()` clamps it.
- `#marquee` — marquee font size / colour; `x`/`y`/`transform` on the `<text>`
  element in [index.html](index.html) place it on the band.

## Good first tweaks

1. More/less jelly: lower `PHYSICS.damping` (bouncier) or raise `PHYSICS.spring`
   (snappier return); widen the push with `PHYSICS.radius` / `PHYSICS.strength`.
2. Different default glow: reorder `LIGHT_SWATCHES` (index 0 is the startup colour).
3. Reposition a chip: nudge its `ANCHORS` entry (SVG-space coordinates).
4. Bolder marquee: bump `#marquee` font-size in [styles.css](styles.css).
