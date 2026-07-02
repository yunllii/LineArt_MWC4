import { AudioController } from "./audio-controller.js";
import { PALETTE, SECTIONS, SOUND_PRESETS, TEXT_PRESETS, THEMES } from "./config.js";
import { SceneController } from "./scene-controller.js";

const ICONS = {
  text:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7h14"/><path d="M8 7v10"/><path d="M16 7v10"/><path d="M10 17h4"/></svg>',
  sound:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5 14h3l4 4V6L8 10H5z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M18.8 6.8a8.3 8.3 0 0 1 0 10.4"/></svg>',
  color:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c3.5 4.1 6 7 6 10.1A6 6 0 1 1 6 13.1C6 10 8.5 7.1 12 3z"/><path d="M9.1 15.2c.7 1 1.7 1.5 2.9 1.5 1.7 0 3.2-1.1 3.8-2.8"/></svg>',
  left:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 7l-5 5 5 5"/><path d="M10 12h9"/></svg>',
  right:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M10 7l5 5-5 5"/><path d="M5 12h9"/></svg>',
  play:
    '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.4v13.2c0 .7.8 1.1 1.4.7l9.3-6.6c.6-.4.6-1.1 0-1.5L9.4 4.7c-.6-.4-1.4 0-1.4.7z"/></svg>',
  pause:
    '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6.5" y="5" width="4.5" height="14" rx="1.5"/><rect x="13" y="5" width="4.5" height="14" rx="1.5"/></svg>',
};

const HINTS = {
  text: "Tune the marquee and drift closer to the front LED band.",
  sound: "Wake up the speaker pod and let the music notes swirl out.",
  color: "Repaint the glow rails and platform accents in one tap.",
};

export async function mountLineArtMWC4(root) {
  root.innerHTML = renderShell();
  const refs = getRefs(root);
  const scene = new SceneController({ canvas: refs.canvas });
  const audio = new AudioController();

  const state = {
    section: "text",
    trayOpen: false,
    textPresetId: TEXT_PRESETS[0].id,
    textValue: TEXT_PRESETS[0].value,
    direction: "left",
    themeId: THEMES[0].id,
    soundPresetId: SOUND_PRESETS[0].id,
    isPlaying: false,
  };

  populateChoices(refs, state);
  wireEvents(refs, state, scene, audio);
  applyState(refs, state, scene);
  scene.start();

  return {
    destroy() {
      audio.stop();
      window.removeEventListener("resize", scene.onResize);
    },
  };
}

function renderShell() {
  return `
    <div class="lineart-app">
      <div class="stage">
        <div class="stage__wash stage__wash--left"></div>
        <div class="stage__wash stage__wash--right"></div>
        <canvas class="stage__canvas" aria-label="Line-art Magic Wheelchair scene"></canvas>
      </div>

      <header class="brand">
        <div class="brand__title">Magic Wheelchair</div>
        <div class="brand__sub">Line Art Controls</div>
      </header>

      <div class="hint" data-hint></div>

      <section class="dock">
        <div class="tray" data-tray></div>
        <nav class="homebar" aria-label="Chair controls">
          <span class="homebar__pill" data-pill></span>
          ${SECTIONS.map(
            (section) => `
              <button class="homebar__tab" type="button" data-tab="${section.id}">
                <span class="homebar__icon">${ICONS[section.id]}</span>
                <span>${section.label}</span>
                <span class="homebar__dot"></span>
              </button>
            `,
          ).join("")}
        </nav>
      </section>
    </div>
  `;
}

function getRefs(root) {
  const host = root.firstElementChild;
  const refs = {
    host,
    canvas: host.querySelector(".stage__canvas"),
    tray: host.querySelector("[data-tray]"),
    hint: host.querySelector("[data-hint]"),
    pill: host.querySelector("[data-pill]"),
    tabs: Array.from(host.querySelectorAll("[data-tab]")),
  };

  refs.tray.innerHTML = `
    <section class="tray__panel" data-panel="text">
      <div class="tray__section">
        <span class="tray__eyebrow">Marquee</span>
        <div class="chip-row" data-text-presets></div>
      </div>
      <label class="field">
        <span class="field__label">Message</span>
        <input class="field__input" data-text-input maxlength="28" placeholder="Type marquee text" />
      </label>
      <div class="toggle-row" data-directions>
        <button type="button" data-direction="left">${ICONS.left}<span>Left</span></button>
        <button type="button" data-direction="right">${ICONS.right}<span>Right</span></button>
      </div>
    </section>

    <section class="tray__panel" data-panel="sound" hidden>
      <div class="tray__section">
        <span class="tray__eyebrow">Speaker Pod</span>
        <div class="chip-row chip-row--stack" data-sound-presets></div>
      </div>
      <button class="player-chip" type="button" data-play-toggle>
        <span class="player-chip__icon" data-play-icon>${ICONS.play}</span>
        <span class="player-chip__label" data-play-label>Play Spotlight Pulse</span>
      </button>
    </section>

    <section class="tray__panel" data-panel="color" hidden>
      <div class="tray__section">
        <span class="tray__eyebrow">Glow Rails</span>
        <div class="swatches" data-theme-swatches></div>
      </div>
    </section>
  `;

  refs.panels = Array.from(refs.tray.querySelectorAll("[data-panel]"));
  refs.textPresets = refs.tray.querySelector("[data-text-presets]");
  refs.soundPresets = refs.tray.querySelector("[data-sound-presets]");
  refs.themeSwatches = refs.tray.querySelector("[data-theme-swatches]");
  refs.textInput = refs.tray.querySelector("[data-text-input]");
  refs.directionButtons = Array.from(refs.tray.querySelectorAll("[data-direction]"));
  refs.playToggle = refs.tray.querySelector("[data-play-toggle]");
  refs.playIcon = refs.tray.querySelector("[data-play-icon]");
  refs.playLabel = refs.tray.querySelector("[data-play-label]");
  return refs;
}

function populateChoices(refs, state) {
  refs.textPresets.innerHTML = TEXT_PRESETS.map(
    (preset) => `
      <button class="chip" type="button" data-text-preset="${preset.id}">
        <span class="chip__label">${preset.label}</span>
        <span class="chip__meta">${preset.value}</span>
      </button>
    `,
  ).join("");

  refs.soundPresets.innerHTML = SOUND_PRESETS.map(
    (preset) => `
      <button class="chip chip--wide" type="button" data-sound-preset="${preset.id}">
        <span class="chip__label">${preset.label}</span>
        <span class="chip__meta">${preset.note}</span>
      </button>
    `,
  ).join("");

  refs.themeSwatches.innerHTML = THEMES.map(
    (theme) => `
      <button
        class="swatch"
        type="button"
        data-theme="${theme.id}"
        title="${theme.label}"
        aria-label="${theme.label}"
        style="--swatch:${theme.lightColor}; --swatch-glow:${theme.blob};"
      >
        <span class="swatch__core"></span>
        <span class="swatch__label">${theme.label}</span>
      </button>
    `,
  ).join("");

  refs.textPresetButtons = Array.from(refs.tray.querySelectorAll("[data-text-preset]"));
  refs.soundPresetButtons = Array.from(refs.tray.querySelectorAll("[data-sound-preset]"));
  refs.themeButtons = Array.from(refs.tray.querySelectorAll("[data-theme]"));
  refs.textInput.value = state.textValue;
}

function wireEvents(refs, state, scene, audio) {
  refs.tabs.forEach((button) => {
    button.addEventListener("click", () => {
      const nextSection = button.dataset.tab;
      if (state.section === nextSection) {
        state.trayOpen = !state.trayOpen;
      } else {
        state.section = nextSection;
        state.trayOpen = true;
      }
      applyState(refs, state, scene);
    });
  });

  refs.textPresetButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const preset = TEXT_PRESETS.find((item) => item.id === button.dataset.textPreset);
      if (!preset) return;
      state.textPresetId = preset.id;
      state.textValue = preset.value;
      refs.textInput.value = preset.value;
      scene.setText({ message: preset.value, direction: state.direction });
      applyState(refs, state, scene);
    });
  });

  refs.textInput.addEventListener("input", () => {
    state.textValue = refs.textInput.value || "MAGIC WHEELCHAIR";
    scene.setText({ message: state.textValue, direction: state.direction });
    applyState(refs, state, scene);
  });

  refs.directionButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.direction = button.dataset.direction;
      scene.setText({ message: state.textValue, direction: state.direction });
      applyState(refs, state, scene);
    });
  });

  refs.soundPresetButtons.forEach((button) => {
    button.addEventListener("click", async () => {
      state.soundPresetId = button.dataset.soundPreset;
      state.isPlaying = false;
      audio.stop();
      applyState(refs, state, scene);
    });
  });

  refs.playToggle.addEventListener("click", async () => {
    const preset = SOUND_PRESETS.find((item) => item.id === state.soundPresetId);
    if (!preset) return;
    state.isPlaying = await audio.togglePreset(preset);
    applyState(refs, state, scene);
  });

  refs.themeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.themeId = button.dataset.theme;
      applyState(refs, state, scene);
    });
  });

  window.addEventListener("resize", () => updatePill(refs, state.section));
}

function applyState(refs, state, scene) {
  const theme = THEMES.find((item) => item.id === state.themeId) || THEMES[0];
  const preset = SOUND_PRESETS.find((item) => item.id === state.soundPresetId) || SOUND_PRESETS[0];

  if (refs.host.dataset.section !== state.section) {
    refs.host.dataset.section = state.section;
    scene.focusSection(state.section);
  }
  scene.setText({ message: state.textValue, direction: state.direction });
  scene.setTheme(theme);

  refs.hint.textContent = HINTS[state.section];

  refs.tabs.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.tab === state.section);
  });

  refs.panels.forEach((panel) => {
    panel.hidden = panel.dataset.panel !== state.section;
  });

  refs.textPresetButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.textPreset === state.textPresetId);
  });

  refs.directionButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.direction === state.direction);
  });

  refs.soundPresetButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.soundPreset === state.soundPresetId);
  });

  refs.themeButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.theme === state.themeId);
  });

  refs.playIcon.innerHTML = state.isPlaying ? ICONS.pause : ICONS.play;
  refs.playLabel.textContent = state.isPlaying ? `Stop ${preset.label}` : `Play ${preset.label}`;

  refs.host.style.setProperty("--nav-blob", sectionColor(state.section, theme));
  refs.host.classList.toggle("is-tray-open", state.trayOpen);
  refs.tray.hidden = !state.trayOpen;
  updatePill(refs, state.section);
}

function updatePill(refs, section) {
  const active = refs.tabs.find((button) => button.dataset.tab === section);
  if (!active) return;
  refs.pill.style.left = `${active.offsetLeft}px`;
  refs.pill.style.width = `${active.offsetWidth}px`;
}

function sectionColor(section, theme) {
  if (section === "sound") return PALETTE.orange;
  if (section === "color") return theme.blob;
  return PALETTE.accentRed;
}
