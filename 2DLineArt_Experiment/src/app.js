import { AudioController } from "./audio-controller.js";
import { TABS, TEXT_PRESETS, LIGHT_SWATCHES, MUSIC_SEQUENCE } from "./config.js";

// ---------------------------------------------------------------------------
// 2D Line-Art MWC4 — front-end interactions.
// The chair SVG is the hero; the three chips are gentle annotations that pin to
// the artwork's pointer leaders. Hovering / dragging over the chair repels the
// ink-line vertices away from the cursor with spring physics, morphing the
// shape; on release every point springs back to its exact original position.
// ---------------------------------------------------------------------------

// ============ TWEAKABLE PARAMETERS (see tweak.md) ============
const PHYSICS = {
  radius: 196, // cursor influence radius (SVG units)
  strength: 3.2, // push-away acceleration at the cursor
  spring: 0.14, // pull back toward the original shape (higher = snappier)
  damping: 0.82, // velocity damping (lower = more jelly, settles faster)
  maxDisp: 70, // clamp so lines never fly off
  sample: 8, // point spacing when sampling the paths (smaller = smoother)
};
// Where the pointer leaders terminate (chip anchors) + the pod that emits notes.
const ANCHORS = {
  text: { x: 956, y: 859 },
  lights: { x: 204, y: 211 },
  music: { x: 42, y: 554 },
  pod: { x: 431, y: 580 },
};
// ============================================================

const svg = document.getElementById("mw4");
const screen = document.getElementById("screen");
const pop = document.getElementById("pop");
const marquee = document.getElementById("marquee");
const phone = document.getElementById("phone");
const resizeHandle = document.getElementById("resize");
const chips = Array.from(document.querySelectorAll(".navitem"));
const pointers = {
  text: document.getElementById("textPointer"),
  lights: document.getElementById("lightsPointer"),
  music: document.getElementById("musicPointer"),
};

const audio = new AudioController(MUSIC_SEQUENCE);

const state = {
  activeTab: null,
  textValue: "I WANT YOU",
  presetIndex: 0,
  lightIndex: 0,
  playing: false,
};

// ---------------------------------------------------------------------------
// Coordinate mapping: SVG user-space -> screen pixels (respects the letterbox
// from preserveAspectRatio, so annotations stay glued to the art when resized).
// ---------------------------------------------------------------------------
function svgToScreen(x, y) {
  const ctm = svg.getScreenCTM();
  const p = svg.createSVGPoint();
  p.x = x;
  p.y = y;
  const s = p.matrixTransform(ctm);
  const rect = screen.getBoundingClientRect();
  return { x: s.x - rect.left, y: s.y - rect.top };
}

// Reposition the open popover when the layout changes (nav items are laid out
// by flexbox now — no manual chip placement needed).
function positionAnnotations() {
  if (state.activeTab) positionPop(state.activeTab);
}

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

// ---------------------------------------------------------------------------
// Popover
// ---------------------------------------------------------------------------
function popContent(tab) {
  if (tab === "text") {
    return `
      <h3 class="pop__title">Marquee</h3>
      <div class="preset-row">
        ${TEXT_PRESETS.map(
          (t, i) =>
            `<button class="preset ${i === state.presetIndex ? "is-active" : ""}" data-preset="${i}">${t}</button>`,
        ).join("")}
      </div>`;
  }
  if (tab === "lights") {
    return `
      <h3 class="pop__title">Glow</h3>
      <div class="swatch-row">
        ${LIGHT_SWATCHES.map(
          (s, i) =>
            `<button class="swatch ${i === state.lightIndex ? "is-active" : ""}" data-swatch="${i}" style="--sw:${s.color}" aria-label="${s.name}"></button>`,
        ).join("")}
      </div>`;
  }
  return `
    <h3 class="pop__title">Music</h3>
    <button class="play-big" id="playBig">
      <span class="play-big__icon">${state.playing ? "||" : "▶"}</span>
      <span>${state.playing ? "Stop motif" : "Play motif"}</span>
    </button>`;
}

function openPop(tab) {
  pop.innerHTML = popContent(tab);
  pop.hidden = false;
  requestAnimationFrame(() => {
    pop.classList.add("is-open");
    positionPop(tab);
  });
  wirePop(tab);
}

function closePop() {
  pop.classList.remove("is-open");
  pop.hidden = true;
}

function positionPop(tab) {
  const chip = chips.find((c) => c.dataset.tab === tab);
  if (!chip) return;
  const srect = screen.getBoundingClientRect();
  const crect = chip.getBoundingClientRect();
  const navTop = crect.top - srect.top;
  pop.style.left = `${srect.width / 2}px`;
  // The popover rises just above the tapped nav item.
  pop.style.top = `${Math.max(12, navTop - pop.offsetHeight - 14)}px`;
}

function wirePop(tab) {
  if (tab === "text") {
    pop.querySelectorAll(".preset").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.presetIndex = Number(btn.dataset.preset);
        state.textValue = TEXT_PRESETS[state.presetIndex];
        marquee.textContent = state.textValue;
        pop.querySelectorAll(".preset").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
      });
    });
  } else if (tab === "lights") {
    pop.querySelectorAll(".swatch").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.lightIndex = Number(btn.dataset.swatch);
        setLight(LIGHT_SWATCHES[state.lightIndex].color);
        pop.querySelectorAll(".swatch").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
      });
    });
  } else if (tab === "music") {
    pop.querySelector("#playBig").addEventListener("click", toggleMusic);
  }
}

function setLight(color) {
  document.documentElement.style.setProperty("--light", color);
}

// ---------------------------------------------------------------------------
// Tabs
// ---------------------------------------------------------------------------
function selectTab(tab) {
  const same = state.activeTab === tab;
  state.activeTab = same ? null : tab;

  chips.forEach((c) => c.classList.toggle("is-active", c.dataset.tab === state.activeTab));
  Object.entries(pointers).forEach(([id, g]) =>
    g.classList.toggle("is-active", id === state.activeTab),
  );

  if (state.activeTab) openPop(state.activeTab);
  else closePop();
}

chips.forEach((chip) => chip.addEventListener("click", () => selectTab(chip.dataset.tab)));

// Close the popover when tapping empty paper.
screen.addEventListener("pointerdown", (e) => {
  if (state.activeTab && !pop.contains(e.target) && !e.target.closest(".navitem")) {
    selectTab(state.activeTab); // toggles off
  }
});

// ---------------------------------------------------------------------------
// Music notes puffing out of the pod
// ---------------------------------------------------------------------------
const GLYPHS = ["♪", "♫", "♬"];
let noteTimer = null;

function toggleMusic() {
  audio.toggle().then((playing) => {
    state.playing = playing;
    const big = pop.querySelector("#playBig");
    if (big) {
      big.innerHTML = `
        <span class="play-big__icon">${playing ? "||" : "▶"}</span>
        <span>${playing ? "Stop motif" : "Play motif"}</span>
      `;
    }
    const musicChip = chips.find((c) => c.dataset.tab === "music");
    musicChip?.classList.toggle("is-playing", playing);
    if (playing) startNotes();
    else stopNotes();
  });
}

function startNotes() {
  if (noteTimer) return;
  const spawn = () => {
    spawnNote();
    noteTimer = setTimeout(spawn, 340);
  };
  spawn();
}
function stopNotes() {
  clearTimeout(noteTimer);
  noteTimer = null;
}

function spawnNote() {
  const p = svgToScreen(ANCHORS.pod.x, ANCHORS.pod.y);
  const el = document.createElement("span");
  el.className = "note";
  el.textContent = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
  el.style.left = `${p.x}px`;
  el.style.top = `${p.y}px`;
  el.style.color = getComputedStyle(document.documentElement).getPropertyValue("--orange");
  screen.appendChild(el);
  const drift = (Math.random() - 0.5) * 80;
  el.animate(
    [
      { transform: "translate(-50%, -50%) scale(0.5)", opacity: 0 },
      { transform: `translate(calc(-50% + ${drift * 0.4}px), -120%) scale(1)`, opacity: 1, offset: 0.3 },
      { transform: `translate(calc(-50% + ${drift}px), -320%) scale(0.9)`, opacity: 0 },
    ],
    { duration: 1800, easing: "cubic-bezier(0.25,0.6,0.4,1)" },
  ).onfinish = () => el.remove();
}

// ---------------------------------------------------------------------------
// Physics line morph: each chair path is sampled into points that carry a tiny
// mass-spring. The cursor repels nearby points (morphing the shape); a spring
// pulls every point back to its original position, so releasing snaps the chair
// back to the exact drawing.
// ---------------------------------------------------------------------------
function pointerToSvg(clientX, clientY) {
  const ctm = svg.getScreenCTM().inverse();
  const p = svg.createSVGPoint();
  p.x = clientX;
  p.y = clientY;
  return p.matrixTransform(ctm);
}

const strands = []; // { el, pts:[{ox,oy,x,y,vx,vy}], cmd:[] }

function buildStrands() {
  const paths = document.querySelectorAll("#chair path");
  paths.forEach((el) => {
    const len = el.getTotalLength();
    if (!len) return;
    const n = Math.max(2, Math.ceil(len / PHYSICS.sample));
    const pts = [];
    const cmd = [];
    let prev = null;
    for (let i = 0; i <= n; i += 1) {
      const pt = el.getPointAtLength((len * i) / n);
      // A large gap between consecutive samples means a sub-path break
      // (a new "M"); otherwise keep drawing the line ("L").
      const isMove = !prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) > PHYSICS.sample * 3;
      cmd.push(isMove ? "M" : "L");
      pts.push({ ox: pt.x, oy: pt.y, x: pt.x, y: pt.y, vx: 0, vy: 0 });
      prev = pt;
    }
    el.setAttribute("stroke-linejoin", "round");
    el.setAttribute("stroke-linecap", "round");
    strands.push({ el, pts, cmd });
  });
  redraw();
}

function redraw() {
  for (const s of strands) {
    let d = "";
    const { pts, cmd } = s;
    for (let i = 0; i < pts.length; i += 1) {
      d += `${cmd[i]}${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)} `;
    }
    s.el.setAttribute("d", d);
  }
}

let cursor = null; // {x,y} in SVG units while the pointer is over the chair
svg.addEventListener("pointermove", (e) => {
  cursor = pointerToSvg(e.clientX, e.clientY);
});
svg.addEventListener("pointerdown", (e) => {
  cursor = pointerToSvg(e.clientX, e.clientY);
});
const dropCursor = () => {
  cursor = null;
};
svg.addEventListener("pointerleave", dropCursor);
svg.addEventListener("pointerup", dropCursor);
svg.addEventListener("pointercancel", dropCursor);

function physicsStep() {
  const { radius, strength, spring, damping, maxDisp } = PHYSICS;
  const r2 = radius * radius;
  let moving = false;

  for (const s of strands) {
    for (const p of s.pts) {
      // Repel away from the cursor with a smooth falloff.
      if (cursor) {
        const dx = p.x - cursor.x;
        const dy = p.y - cursor.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < r2 && d2 > 0.0001) {
          const dist = Math.sqrt(d2);
          const force = (strength * (1 - dist / radius)) / dist;
          p.vx += dx * force;
          p.vy += dy * force;
        }
      }
      // Spring back to the original position + damping.
      p.vx += (p.ox - p.x) * spring;
      p.vy += (p.oy - p.y) * spring;
      p.vx *= damping;
      p.vy *= damping;
      p.x += p.vx;
      p.y += p.vy;

      // Clamp displacement so lines never fly off.
      const ddx = p.x - p.ox;
      const ddy = p.y - p.oy;
      const dd = Math.hypot(ddx, ddy);
      if (dd > maxDisp) {
        p.x = p.ox + (ddx / dd) * maxDisp;
        p.y = p.oy + (ddy / dd) * maxDisp;
      }
      if (!moving && (Math.abs(p.vx) > 0.05 || Math.abs(p.vy) > 0.05 || dd > 0.15)) {
        moving = true;
      }
    }
  }
  // Only rewrite the DOM when something is actually in motion (or being pushed).
  if (moving || cursor) redraw();
}

function tick() {
  physicsStep();
  requestAnimationFrame(tick);
}

// ---------------------------------------------------------------------------
// Resizable phone frame
// ---------------------------------------------------------------------------
(function initResize() {
  let dragging = false;
  let startY = 0;
  let startH = 0;
  const setH = (h) => {
    const clamped = clamp(h, 460, window.innerHeight * 0.98);
    phone.style.setProperty("--ph-h", `${clamped}px`);
  };
  resizeHandle.addEventListener("pointerdown", (e) => {
    dragging = true;
    startY = e.clientY;
    startH = phone.getBoundingClientRect().height;
    resizeHandle.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  resizeHandle.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    setH(startH + (e.clientY - startY));
    positionAnnotations();
  });
  resizeHandle.addEventListener("pointerup", () => {
    dragging = false;
  });
})();

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
function boot() {
  marquee.textContent = state.textValue;
  setLight(LIGHT_SWATCHES[state.lightIndex].color);
  positionAnnotations();
  buildStrands();
  tick();
}

// Debug hook (manual physics stepping for preview environments without rAF).
if (typeof window !== "undefined") {
  window.__phys = {
    strands,
    step: physicsStep,
    redraw,
    setCursor: (x, y) => {
      cursor = { x, y };
    },
    drop: () => {
      cursor = null;
    },
  };
}

window.addEventListener("resize", positionAnnotations);
if (document.fonts?.ready) document.fonts.ready.then(positionAnnotations);
// Wait a frame so the SVG has laid out before we measure it.
requestAnimationFrame(() => requestAnimationFrame(boot));
