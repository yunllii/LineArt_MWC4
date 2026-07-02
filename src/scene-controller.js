import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { PALETTE, SECTIONS } from "./config.js";
import { createChair, createLedTexture } from "./line-art-chair.js";

// ---------------------------------------------------------------------------
// SceneController — owns the Three.js scene, the line-art chair, the orbit
// camera, the animated per-section camera focus, the painterly colour blobs
// and the small "sound" music-note particles.
// ---------------------------------------------------------------------------

// ============ TWEAKABLE MOTION / VIEW PARAMETERS ============
const VIEWS = {
  // dir  : camera offset direction from the look-at target (normalised).
  // dist : distance from target (smaller = closer / bigger on screen).
  // aim  : "home" | "text" | "sound" | "color" -> which chair anchor to frame.
  home: { dir: [0.14, 0.18, 1], dist: 9.6, aim: "home" },
  text: { dir: [0.06, 0.30, 1], dist: 6.2, aim: "text" },
  sound: { dir: [0.26, 0.34, 1], dist: 4.2, aim: "sound" },
  color: { dir: [0.12, 0.12, 1], dist: 6.4, aim: "color" },
};
const FOCUS_DURATION = 1.15; // seconds for a camera focus transition
const IDLE_BOB = 0.05; // amplitude of the chair's gentle idle float
const BLOB_OPACITY = 0.32; // painterly blob translucency
const BLOB_BEHIND = 1.1; // how far the blob sits behind its anchor (world units)
// ============================================================

export class SceneController {
  constructor({ canvas, modelUrl } = {}) {
    this.canvas = canvas;
    this.modelUrl = modelUrl;
    this.section = "text";

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    this.camera.position.set(1, 3.2, 9.4);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.enableZoom = true;
    this.controls.minDistance = 3;
    this.controls.maxDistance = 14;
    this.controls.minPolarAngle = 0.25;
    this.controls.maxPolarAngle = Math.PI * 0.62;
    this.controls.target.set(0, 2.1, 0);

    this.clock = new THREE.Clock();

    // Chair (loaded asynchronously from the GLB) ------------------------
    this.chair = null;
    this.chairPivot = new THREE.Group(); // used for the idle bob
    this.scene.add(this.chairPivot);

    // Colour blobs ------------------------------------------------------
    this.blobGroup = new THREE.Group();
    this.scene.add(this.blobGroup);
    this.blob = makeBlob(SECTIONS[0].blob);
    this.blobHalo = makeBlob(SECTIONS[0].blob, 1.5, 0.14);
    this.blobGroup.add(this.blobHalo.mesh, this.blob.mesh);
    this.blobGroup.visible = false; // revealed once the chair is in place
    this.blobState = { pos: new THREE.Vector3(0, 2, 1.5), scale: 1, progress: 1, color: new THREE.Color(SECTIONS[0].blob) };
    this.blobTargetPos = this.blobState.pos.clone();
    this.blobTargetScale = blobScaleFor("text");

    // Music notes -------------------------------------------------------
    this.noteGroup = new THREE.Group();
    this.scene.add(this.noteGroup);
    this.notes = [];
    this.noteTextures = null;
    this.noteSpawnClock = 0;

    // Camera focus transition state ------------------------------------
    this.transition = null;

    // Live text / theme -------------------------------------------------
    this.currentMessage = "I WANT YOU";
    this.currentTheme = { lightColor: PALETTE.accentRed, ledTextColor: "#fff3d6", ledGlowColor: "#ffd9df", blob: PALETTE.accentRed };
    this._lightColor = new THREE.Color(this.currentTheme.lightColor);
    this.scrollDir = -1;
    this._pendingFocus = "text";

    this.onResize = this.onResize.bind(this);
    this.animate = this.animate.bind(this);
    window.addEventListener("resize", this.onResize);
    this.onResize();

    // Kick off the async model load; chair-dependent state is applied on ready.
    this.ready = this._loadChair();
  }

  async _loadChair() {
    const chair = await createChair(this.modelUrl);
    this.chair = chair;
    this.chairPivot.add(chair.group);
    chair.setLineResolution(this.canvas.clientWidth || 1, this.canvas.clientHeight || 1);

    // Apply any state that arrived before the model was ready.
    this.applyTheme();
    this.applyText();
    this.blobGroup.visible = true;
    this.focusSection(this._pendingFocus || "text", true);
    return chair;
  }

  start() {
    this.animate();
  }

  // ---- section focus -----------------------------------------------------
  focusSection(id, instant = false) {
    this.section = id;
    if (!this.chair) {
      this._pendingFocus = id; // applied once the chair finishes loading
      return;
    }
    const view = VIEWS[id] || VIEWS.home;
    const target = this.chair.anchors[view.aim].clone();
    const dir = new THREE.Vector3(...view.dir).normalize();
    const camPos = target.clone().addScaledVector(dir, view.dist);

    if (instant) {
      this.controls.target.copy(target);
      this.camera.position.copy(camPos);
      this.controls.update();
    } else {
      this.transition = {
        t: 0,
        fromPos: this.camera.position.clone(),
        fromTarget: this.controls.target.clone(),
        toPos: camPos,
        toTarget: target,
      };
      this.controls.enabled = false;
    }

    // Bloom a fresh blob around the new control area.
    this.blobTargetPos = this.chair.anchors[view.aim].clone();
    this.blobTargetScale = blobScaleFor(id);
    const section = SECTIONS.find((s) => s.id === id);
    const blobColor = id === "color" ? this.currentTheme.blob : section?.blob || PALETTE.accentRed;
    this.blobState.color.set(blobColor);
    this.blobState.progress = 0; // restart the "forming" animation
  }

  // ---- text / theme ------------------------------------------------------
  setText({ message, direction }) {
    if (message != null) this.currentMessage = message;
    if (direction) this.scrollDir = direction === "right" ? 1 : -1;
    this.applyText();
  }

  applyText() {
    if (!this.chair) return;
    const texture = createLedTexture({
      message: `   ${this.currentMessage.toUpperCase()}   `,
      textColor: this.currentTheme.ledTextColor,
      glowColor: this.currentTheme.ledGlowColor,
    });
    this.ledTexture?.dispose?.();
    this.ledTexture = texture;
    this.chair.setLedTexture(texture);
  }

  setTheme(theme) {
    this.currentTheme = theme;
    this._lightColor = new THREE.Color(theme.lightColor);
    this.applyTheme();
    this.applyText(); // re-tint the marquee glow
    if (this.section === "color") {
      this.blobState.color.set(theme.blob);
    }
  }

  applyTheme() {
    if (!this.chair) return;
    this.chair.setLightColor(this.currentTheme.lightColor);
  }

  // ---- resize ------------------------------------------------------------
  onResize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.chair?.setLineResolution(w, h);
  }

  // ---- music notes -------------------------------------------------------
  ensureNoteTextures() {
    if (this.noteTextures) return;
    this.noteTextures = ["♪", "♫", "♬"].map((glyph) => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const ctx = c.getContext("2d");
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "900 96px Georgia, serif";
      ctx.fillStyle = "#1a181c";
      ctx.fillText(glyph, 64, 68);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    });
  }

  updateNotes(delta) {
    const emit = this.section === "sound";
    if (emit) {
      this.ensureNoteTextures();
      this.noteSpawnClock += delta;
      while (this.noteSpawnClock >= 0.34) {
        this.noteSpawnClock -= 0.34;
        [-1, 1].forEach((s) => this.spawnNote(s));
      }
    }
    for (let i = this.notes.length - 1; i >= 0; i -= 1) {
      const n = this.notes[i];
      n.age += delta;
      if (n.age >= n.life) {
        this.noteGroup.remove(n.sprite);
        n.sprite.material.dispose();
        this.notes.splice(i, 1);
        continue;
      }
      n.sprite.position.addScaledVector(n.vel, delta);
      n.sprite.position.x += Math.sin(n.age * 6 + n.phase) * delta * 0.05;
      const fade = Math.sin((n.age / n.life) * Math.PI);
      n.sprite.material.opacity = fade * 0.85;
    }
  }

  spawnNote(side) {
    if (!this.noteTextures?.length || !this.chair) return;
    const a = this.chair.anchors.sound;
    const tex = this.noteTextures[Math.floor(Math.random() * this.noteTextures.length)];
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false });
    const sprite = new THREE.Sprite(mat);
    const size = 0.16 + Math.random() * 0.06;
    sprite.scale.setScalar(size);
    sprite.position.set(a.x + side * 0.42, a.y + 0.1, a.z + 0.28);
    this.noteGroup.add(sprite);
    this.notes.push({
      sprite,
      vel: new THREE.Vector3(side * 0.18 * (0.6 + Math.random()), 0.5 + Math.random() * 0.25, 0.05),
      age: 0,
      life: 1.6 * (0.8 + Math.random() * 0.4),
      phase: Math.random() * Math.PI * 2,
    });
    if (this.notes.length > 24) {
      const old = this.notes.shift();
      this.noteGroup.remove(old.sprite);
      old.sprite.material.dispose();
    }
  }

  // ---- blob update -------------------------------------------------------
  updateBlob(delta, elapsed) {
    const s = this.blobState;
    // Ease the "forming" progress with a springy overshoot feel.
    s.progress = Math.min(1, s.progress + delta / 0.7);
    const eased = easeOutBack(s.progress);
    s.pos.lerp(this.blobTargetPos, Math.min(1, delta * 4));
    const breathe = 1 + Math.sin(elapsed * 1.6) * 0.04;
    const scale = this.blobTargetScale * eased * breathe;

    // Push the blob behind the anchor (along the camera's view direction) so
    // the chair's linework always floats over the painterly highlight.
    const forward = this.camera.getWorldDirection(this._fwd || (this._fwd = new THREE.Vector3()));
    const behind = this._behindPos || (this._behindPos = new THREE.Vector3());
    behind.copy(s.pos).addScaledVector(forward, BLOB_BEHIND);

    [this.blob, this.blobHalo].forEach((b, idx) => {
      b.mesh.position.copy(behind);
      b.mesh.quaternion.copy(this.camera.quaternion);
      const mult = idx === 0 ? 1 : 1.55;
      b.mesh.scale.setScalar(scale * mult);
      b.mesh.material.color.copy(s.color);
      b.spin += delta * (idx === 0 ? 0.15 : -0.1);
      b.mesh.rotateZ(b.spin * delta);
    });
  }

  // ---- main loop ---------------------------------------------------------
  animate() {
    requestAnimationFrame(this.animate);
    const delta = Math.min(this.clock.getDelta(), 1 / 30);
    const elapsed = this.clock.elapsedTime;

    // Camera focus transition.
    if (this.transition) {
      this.transition.t = Math.min(1, this.transition.t + delta / FOCUS_DURATION);
      const e = easeInOutCubic(this.transition.t);
      this.camera.position.lerpVectors(this.transition.fromPos, this.transition.toPos, e);
      this.controls.target.lerpVectors(this.transition.fromTarget, this.transition.toTarget, e);
      if (this.transition.t >= 1) {
        this.transition = null;
        this.controls.enabled = true;
      }
    }

    // Gentle idle float for a playful, hand-animated feel.
    this.chairPivot.position.y = Math.sin(elapsed * 0.9) * IDLE_BOB;
    this.chairPivot.rotation.z = Math.sin(elapsed * 0.6) * 0.006;

    // Scroll the LED marquee.
    if (this.ledTexture) {
      this.ledTexture.offset.x += delta * 0.12 * this.scrollDir;
    }

    // Breathing glow on the light strips.
    if (this.chair) {
      const breath = 0.72 + 0.28 * (0.5 + 0.5 * Math.sin(elapsed * 1.8));
      this.chair.parts.lightStrips.forEach((m) => {
        m.color.copy(this._lightColor);
        m.color.multiplyScalar(breath + 0.3);
      });
    }

    this.updateBlob(delta, elapsed);
    this.updateNotes(delta);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  blobBaseLight() {
    return this._lightColor || (this._lightColor = new THREE.Color(this.currentTheme.lightColor));
  }
}

// ---------------------------------------------------------------------------
// Blob factory — an organic, wobbly closed shape used as a painterly highlight.
// ---------------------------------------------------------------------------
function makeBlob(color, points = 14, opacity = BLOB_OPACITY) {
  const shape = new THREE.Shape();
  const verts = [];
  const seed = Math.random() * 10;
  for (let i = 0; i < points; i += 1) {
    const a = (i / points) * Math.PI * 2;
    const r = 0.5 + noise2(Math.cos(a) + seed, Math.sin(a) + seed) * 0.28;
    verts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r * 0.92));
  }
  shape.moveTo(verts[0].x, verts[0].y);
  for (let i = 1; i <= verts.length; i += 1) {
    const cur = verts[i % verts.length];
    const prev = verts[i - 1];
    const midX = (prev.x + cur.x) / 2;
    const midY = (prev.y + cur.y) / 2;
    shape.quadraticCurveTo(prev.x, prev.y, midX, midY);
  }
  const geo = new THREE.ShapeGeometry(shape, 24);
  const mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(color),
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -1;
  return { mesh, spin: 0 };
}

function blobScaleFor(id) {
  switch (id) {
    case "text":
      return 1.7;
    case "sound":
      return 1.15;
    case "color":
      return 2.1;
    default:
      return 1.8;
  }
}

// ---------------------------------------------------------------------------
// Easing + tiny value-noise helpers
// ---------------------------------------------------------------------------
function easeInOutCubic(v) {
  return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
}
function easeOutBack(v) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2);
}
function noise2(x, y) {
  const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return s - Math.floor(s);
}
