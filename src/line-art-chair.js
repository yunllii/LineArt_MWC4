import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { PALETTE, LED_FONT } from "./config.js";

// ---------------------------------------------------------------------------
// line-art-chair.js
// The Magic Wheelchair rendered as line art, derived DIRECTLY from the real
// GLB so the proportions match the physical chair exactly. For every mesh we
// extract its feature edges (creases + boundaries) and draw them as bold black
// "ink" strokes (fat lines). Flat colour fills are kept only for the accent
// regions the app controls:
//   • Chair_Red  -> the red platform / rails / button        (Magic red)
//   • Pedestal   -> the console screen block                 (purple)
//   • LED_Strip  -> the seat-back glow rails                 (recolourable)
//   • LED_Text   -> the marquee band                         (scrolling texture)
// Gray / black body geometry becomes line-only, so the warm paper shows
// through and the chair reads as a hand-drawn illustration in 3D.
// ---------------------------------------------------------------------------

// ============ TWEAKABLE PARAMETERS (see tweak.md) ============
export const CHAIR = {
  modelUrl: "./MWC4_testSeparate.glb",
  targetHeight: 4.6, // world height the chair is normalised to
  edgeThreshold: 46, // degrees; higher = fewer, cleaner feature lines
  lineWidth: 2.6, // ink stroke weight in screen pixels
  lineWidthThin: 1.8, // thinner weight for busy detail meshes
  fillOpacity: 0.96, // opacity of the flat colour accents
  // Interior clutter cull: drop body edges that sit low AND near the middle
  // (the platform's internal frame grating), keeping the outer rim, feet, seat
  // and every accent. Set cullRadius huge to disable.
  cullYBelow: 1.15, // only cull segments whose top is below this height
  cullRadius: 1.75, // ...and within this horizontal radius of the axis
};

// Material-name -> role. Anything not listed is treated as line-only body.
// NOTE: Chair_Red is the whole upholstered seat shell, so it is NOT filled —
// in the reference illustrations the seat is bare line-art on paper. Colour is
// reserved for the small accent regions (button, screen, glow rails, marquee).
const MATERIAL_ROLE = {
  Chair_Red: "body",
  Chair_Gray: "body",
  Chair_BlackBase: "body",
  Pedestal: "screen", // console screen block -> purple
  LED_Strip: "light", // seat-back rim light rails -> recolourable glow
  Back_Panel: "backPanel",
  LED_Text: "led", // platform marquee -> scrolling texture
};

// Drop line segments that lie low AND near the central axis — the platform's
// internal frame grating — while keeping the outer rim, feet and anything that
// rises into the seat. Returns a flat Float32Array of kept segment positions.
function cullInteriorSegments(pos) {
  const kept = [];
  const yCut = CHAIR.cullYBelow;
  const rCut = CHAIR.cullRadius;
  for (let i = 0; i < pos.length; i += 6) {
    const ay = pos[i + 1];
    const by = pos[i + 4];
    const ra = Math.hypot(pos[i], pos[i + 2]);
    const rb = Math.hypot(pos[i + 3], pos[i + 5]);
    const interiorLow = Math.max(ay, by) < yCut && ra < rCut && rb < rCut;
    if (!interiorLow) {
      for (let k = 0; k < 6; k += 1) kept.push(pos[i + k]);
    }
  }
  return kept;
}

function hasAncestorName(obj, name) {
  let o = obj;
  while (o) {
    if (o.name === name) return true;
    o = o.parent;
  }
  return false;
}

// ---------------------------------------------------------------------------
// createChair — async (loads the GLB). Returns the same shape the scene
// controller expects: { group, anchors, parts, ledBand, button, lineMaterials,
// setLightColor, setLedTexture, setLineResolution }.
// ---------------------------------------------------------------------------
export async function createChair(modelUrl = CHAIR.modelUrl) {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(modelUrl);
  const root = gltf.scene;

  // --- normalise: uniform scale to target height, centre on X/Z, sit on Y=0 --
  root.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  root.scale.multiplyScalar(CHAIR.targetHeight / size.y);
  root.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(root);
  const center = box.getCenter(new THREE.Vector3());
  root.position.x -= center.x;
  root.position.z -= center.z;
  root.position.y -= box.min.y;
  root.updateMatrixWorld(true);

  // (The control side is oriented toward the camera after baking — see the
  // group flip below, which uses the real marquee position.)

  // --- build the line-art group ----------------------------------------------
  const group = new THREE.Group();
  group.name = "LineArtChair";

  const lineMaterials = [];
  const parts = { lightStrips: [], screenPanels: [], speakers: new THREE.Group() };
  parts.speakers.visible = false; // speakers are anchor-only empties in the GLB
  group.add(parts.speakers);

  const inkColor = new THREE.Color(PALETTE.ink);
  const roleBounds = {}; // role -> Box3 (world space) for anchor computation
  let ledBand = null;
  let buttonMesh = null;

  const addBounds = (role, geom) => {
    geom.computeBoundingBox();
    const b = geom.boundingBox.clone();
    if (!roleBounds[role]) roleBounds[role] = b;
    else roleBounds[role].union(b);
  };

  const makeLine = (geom, { thin = false, cull = false } = {}) => {
    const edges = new THREE.EdgesGeometry(geom, CHAIR.edgeThreshold);
    const lineGeo = new LineSegmentsGeometry();
    const pos = edges.attributes.position?.array;
    if (cull && pos) {
      lineGeo.setPositions(cullInteriorSegments(pos));
    } else {
      lineGeo.fromEdgesGeometry(edges);
    }
    const mat = new LineMaterial({
      color: inkColor.getHex(),
      linewidth: thin ? CHAIR.lineWidthThin : CHAIR.lineWidth,
      worldUnits: false, // width in screen pixels -> clean, constant ink weight
      alphaToCoverage: true,
    });
    lineMaterials.push(mat);
    const line = new LineSegments2(lineGeo, mat);
    line.renderOrder = 2;
    edges.dispose();
    return line;
  };

  const makeFill = (geom, color, { recolour = false, panel = false } = {}) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: CHAIR.fillOpacity,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.renderOrder = 1;
    if (recolour) parts.lightStrips.push(mat);
    if (panel) parts.screenPanels.push(mat);
    return mesh;
  };

  // Traverse every mesh, bake its world transform into the geometry, then
  // classify it into line + optional flat fill by material role.
  root.updateMatrixWorld(true);
  const meshes = [];
  root.traverse((obj) => {
    if (obj.isMesh && obj.geometry) meshes.push(obj);
  });

  for (const mesh of meshes) {
    // The red button lives inside the Button node but shares the Chair_Red
    // material, so isolate it by node name before falling back to material.
    const isButton = hasAncestorName(mesh, "Button");
    const role = isButton ? "button" : MATERIAL_ROLE[mesh.material?.name] ?? "body";
    let geom = mesh.geometry.clone();
    geom.applyMatrix4(mesh.matrixWorld);
    // Weld coincident vertices so EdgesGeometry finds real creases, not every
    // triangle edge. (Wrapped in try — some geometries lack the attributes.)
    try {
      geom = mergeVertices(geom, 1e-4);
    } catch {
      /* keep un-welded geometry */
    }

    if (role === "led") {
      // Marquee band: reuse the panel geometry with the LED texture.
      addBounds("led", geom);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        transparent: true,
      });
      ledBand = new THREE.Mesh(geom, mat);
      ledBand.name = "LedBand";
      ledBand.renderOrder = 1;
      group.add(ledBand);
      group.add(makeLine(geom, { thin: true }));
      continue;
    }

    addBounds(role, geom);

    // Flat colour fills for the accent regions only.
    if (role === "button") {
      group.add(makeFill(geom, PALETTE.accentRed));
      buttonMesh = buttonMesh || group.children[group.children.length - 1];
    } else if (role === "screen") {
      group.add(makeFill(geom, PALETTE.purple, { panel: true }));
    } else if (role === "light") {
      group.add(makeFill(geom, PALETTE.accentRed, { recolour: true }));
    }
    // Seat shell + gray/black body + back panel stay line-only (paper shows
    // through), matching the hand-drawn reference illustrations.

    const thin = role === "light" || role === "backPanel" || role === "button";
    group.add(makeLine(geom, { thin, cull: role === "body" }));
  }

  // --- orient the control side (marquee / button / screen / rails) toward +Z --
  // In the GLB these accents sit on the −Z face; flip the group 180° so they
  // face the default camera. Anchors are computed in local space and then
  // flipped to match (a 180° Y-rotation maps (x,y,z) -> (−x,y,−z)).
  const centerOf = (role, fallback) => {
    const b = roleBounds[role];
    return b ? b.getCenter(new THREE.Vector3()) : fallback.clone();
  };
  const fullBox = new THREE.Box3().setFromObject(group);
  const fullCenter = fullBox.getCenter(new THREE.Vector3());

  const ledCenter = centerOf("led", new THREE.Vector3(0, 0.75, fullBox.min.z));
  const lightCenter = centerOf("light", new THREE.Vector3(0, fullCenter.y + 0.6, 0));
  const buttonCenter = centerOf("button", centerOf("screen", fullCenter));

  const flip = ledCenter.z < 0;
  if (flip) {
    group.rotation.y = Math.PI;
    group.updateMatrixWorld(true);
  }
  const F = flip ? -1 : 1; // apply the flip to world-space anchors

  const anchors = {
    home: new THREE.Vector3(0, fullCenter.y, 0),
    // Marquee sits on the platform face; frame it slightly outward + up.
    text: new THREE.Vector3(0, ledCenter.y + 0.15, (ledCenter.z + 0.35 * Math.sign(ledCenter.z || 1)) * F),
    // Button / speaker pod on top of the console.
    sound: new THREE.Vector3(0, buttonCenter.y + 0.1, (buttonCenter.z + 0.4 * Math.sign(buttonCenter.z || 1)) * F),
    // Seat-back glow rails.
    color: new THREE.Vector3(0, lightCenter.y + 0.2, lightCenter.z * F),
  };

  // --- live recolouring / texture --------------------------------------------
  function setLightColor(hex) {
    const c = new THREE.Color(hex);
    parts.lightStrips.forEach((m) => m.color.copy(c));
  }
  function setLedTexture(texture) {
    if (!ledBand) return;
    // We view the marquee panel from its back face, which mirrors the artwork —
    // flip the texture horizontally so the message reads left-to-right.
    texture.center.set(0.5, 0.5);
    texture.repeat.x = -1;
    ledBand.material.map = texture;
    ledBand.material.needsUpdate = true;
  }
  function setLineResolution(w, h) {
    lineMaterials.forEach((m) => m.resolution.set(w, h));
  }

  return {
    group,
    anchors,
    parts,
    ledBand,
    button: buttonMesh,
    lineMaterials,
    setLightColor,
    setLedTexture,
    setLineResolution,
  };
}

// ---------------------------------------------------------------------------
// LED dot-matrix marquee texture (ported from the Turnaround build). Rendered
// dark with lit dots so it reads as a screen against the paper platform.
// ---------------------------------------------------------------------------
export function createLedTexture({
  message,
  textColor = "#fff3d6",
  glowColor = "#ffd9df",
  offColor = "#1c1a20",
}) {
  const columns = 200;
  const rows = 20;
  const pitch = 12;
  const width = columns * pitch;
  const height = rows * pitch;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = offColor;
  ctx.fillRect(0, 0, width, height);

  const grid = document.createElement("canvas");
  grid.width = columns;
  grid.height = rows;
  const gctx = grid.getContext("2d");
  gctx.fillStyle = "#000000";
  gctx.fillRect(0, 0, columns, rows);
  drawLedMessage(gctx, message, columns, rows);

  const image = gctx.getImageData(0, 0, columns, rows).data;
  const radius = pitch * 0.24;

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < columns; col += 1) {
      const cx = Math.floor(col * pitch + pitch * 0.5);
      const cy = Math.floor(row * pitch + pitch * 0.5);
      const lit = image[(row * columns + col) * 4] > 30;
      if (!lit) {
        ctx.fillStyle = "rgba(255,255,255,0.05)";
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 0.8, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      const glow = ctx.createRadialGradient(cx, cy, radius * 0.1, cx, cy, pitch);
      glow.addColorStop(0, glowColor);
      glow.addColorStop(0.45, `${glowColor}cc`);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, pitch, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = textColor;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

function drawLedMessage(ctx, message, columns, rows) {
  const scale = 2;
  const glyphWidth = 5 * scale;
  const glyphHeight = 7 * scale;
  const letterSpacing = scale;
  const wordSpacing = scale * 3;
  const top = Math.floor((rows - glyphHeight) / 2);

  const advance = (char) =>
    char === " " ? wordSpacing + glyphWidth : glyphWidth + letterSpacing;

  const drawChar = (char, startX) => {
    const pattern = LED_FONT[char] || LED_FONT[" "];
    for (let row = 0; row < pattern.length; row += 1) {
      for (let col = 0; col < pattern[row].length; col += 1) {
        if (pattern[row][col] !== "1") continue;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(startX + col * scale, top + row * scale, scale, scale);
      }
    }
    return advance(char);
  };

  const normalized = message.toUpperCase();
  let tileWidth = 0;
  for (const char of normalized) tileWidth += advance(char);
  tileWidth += scale * 4;

  for (let x = 0; x < columns + tileWidth; x += tileWidth) {
    let cursor = x;
    for (const char of normalized) cursor += drawChar(char, cursor);
  }
}
