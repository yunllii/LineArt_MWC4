# MWC4 Line Art Tweaks

This project is set up so the main visual personality lives in a few small parameter groups.

## Scene motion

File: [src/scene-controller.js](/Users/yunli/Documents/LineArt_MWC4/src/scene-controller.js)

- `VIEWS`: per-tab camera framing.
  - `dir`: the camera offset direction from the target anchor.
  - `dist`: how close the camera sits to that area.
  - `aim`: which anchor on the chair to frame.
- `FOCUS_DURATION`: how long the tab-to-tab camera move takes.
- `IDLE_BOB`: the chair's gentle floating motion.
- `BLOB_OPACITY`: opacity of the painterly focus blob.
- `BLOB_BEHIND`: how far the blob sits behind its anchor so the chair's
  linework always floats over the highlight.
- `blobScaleFor()`: per-tab blob size around Text, Sound, and Color.

## Chair drawing (derived from the GLB)

File: [src/line-art-chair.js](/Users/yunli/Documents/LineArt_MWC4/src/line-art-chair.js)

The chair is NOT hand-modelled — it is built from the real model
`MWC4_testSeparate.glb`. Every mesh's *feature edges* (creases + boundaries)
are extracted and drawn as bold black "ink" fat-lines, so the proportions match
the physical chair exactly. Flat colour fills are kept only for the accent
regions the app controls; the seat shell and frame stay line-only so the warm
paper shows through, matching the reference illustrations.

`CHAIR` parameters:
- `modelUrl`: which GLB to load.
- `targetHeight`: world height the chair is normalised to (drives camera framing).
- `edgeThreshold`: degrees — **the main cleanliness knob**. Higher = fewer,
  cleaner feature lines (fewer creases); lower = more detail/busier.
- `lineWidth` / `lineWidthThin`: ink stroke weight in screen pixels (bold vs the
  thinner weight used for the glow rails, back panel and button).
- `fillOpacity`: opacity of the flat colour accents.
- `cullYBelow` + `cullRadius`: the interior-clutter cull. Body edges that sit
  below `cullYBelow` **and** within `cullRadius` of the centre axis (the
  platform's internal frame grating) are dropped, while the outer rim, feet,
  seat and every accent are kept. Raise `cullRadius` toward the platform radius
  (~2.4) to hide more of the base; set it to a huge value to disable culling.

`MATERIAL_ROLE` maps GLB material names to how they are drawn:
- `Chair_Red` / `Chair_Gray` / `Chair_BlackBase` → line-only body.
- `Pedestal` → purple console screen fill.
- `LED_Strip` → recolourable glow rails (driven by the Color tab / `THEMES`).
- `LED_Text` → the scrolling marquee band (dot-matrix texture).
- The red button is isolated by the `Button` node name (it shares `Chair_Red`).

Anchors (`anchors.text/sound/color/home`) are computed from the baked geometry
bounds, so the camera always frames the real marquee / button / rails.

## Palette

Files:
- [src/config.js](/Users/yunli/Documents/LineArt_MWC4/src/config.js)
- [styles.css](/Users/yunli/Documents/LineArt_MWC4/styles.css)

- `PALETTE.paper` and `PALETTE.paperDeep`: overall warm paper feel.
- `PALETTE.ink`: black outline color.
- `PALETTE.accentRed`: signature Magic Wheelchair red.
- `PALETTE.purple` and `PALETTE.orange`: supporting highlight tones.
- `THEMES`: Color-tab presets that recolor the glow rails, blob emphasis, and LED tint.
- `--nav-blob`: active-tab accent color for the bottom navigation and tray.

## Minimal UI

File: [src/widget.js](/Users/yunli/Documents/LineArt_MWC4/src/widget.js)

- `HINTS`: the handwritten helper line above the controls.
- `TEXT_PRESETS`, `SOUND_PRESETS`, and `THEMES` are used directly in the compact bottom tray.
- `sectionColor()`: decides how the active tab tint behaves.

## Good first tweaks

1. Clean up / busy up the linework: raise or lower `CHAIR.edgeThreshold`
   (and tune `CHAIR.cullRadius` to hide more of the platform frame).
2. Push the close-up views harder: lower `VIEWS.text.dist` or `VIEWS.sound.dist`.
3. Make focus transitions calmer: reduce `IDLE_BOB` and increase `FOCUS_DURATION`.
4. Make highlights louder: increase `BLOB_OPACITY` and tune the stage washes in [styles.css](/Users/yunli/Documents/LineArt_MWC4/styles.css).
