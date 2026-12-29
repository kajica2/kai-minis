// ui-themes.js
// Six coherent visual + interaction schemas. Each one defines:
//   - id, name, desc
//   - a small SVG swatch (used in the picker)
//   - CSS custom-property values applied at :root via class
//
// Switching is a single class swap on <html>; all component styles
// read from CSS variables so the rest of the app reflows instantly.

export const THEMES = [
  {
    id: "glass",
    name: "Glassmorphism",
    desc: "Frosted blur, gradient borders, translucent panels",
    swatch: `<svg viewBox="0 0 32 32" width="22" height="22">
      <defs>
        <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#7df9ff"/><stop offset="1" stop-color="#ff4dd2"/>
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="24" height="24" rx="7" fill="url(#g1)" opacity=".25"/>
      <rect x="4" y="4" width="24" height="24" rx="7" fill="none" stroke="url(#g1)" stroke-width="1.5"/>
      <path d="M8 14 L24 14 M8 20 L20 20" stroke="#fff" stroke-width="1.4" opacity=".7" stroke-linecap="round"/>
    </svg>`,
    vars: {
      "--bg":            "#0a0612",
      "--bg-2":          "#120a22",
      "--ink":           "#f4eaff",
      "--ink-dim":       "rgba(244,234,255,.62)",
      "--ink-mute":      "rgba(244,234,255,.38)",
      "--accent":        "#7df9ff",
      "--accent-2":      "#ff4dd2",
      "--accent-soft":   "rgba(125,249,255,.18)",
      "--panel-bg":      "rgba(255,255,255,.05)",
      "--panel-border":  "rgba(255,255,255,.14)",
      "--panel-radius":  "22px",
      "--btn-radius":    "999px",
      "--shadow":        "0 6px 24px rgba(0,0,0,.35)",
      "--inset":         "inset 0 1px 0 rgba(255,255,255,.10)",
      "--blur":          "blur(14px)",
      "--font":          "system-ui, -apple-system, Segoe UI, Roboto, sans-serif",
      "--mono":          "ui-monospace, SF Mono, Menlo, monospace",
      "--is-flat":       "0",
      "--is-frosted":    "1",
    },
  },

  {
    id: "neumorph",
    name: "Neumorphism",
    desc: "Soft inset/outset shadows, monochrome, low contrast",
    swatch: `<svg viewBox="0 0 32 32" width="22" height="22">
      <rect x="3" y="3" width="26" height="26" rx="9" fill="#e0e5ec"/>
      <rect x="6" y="6" width="20" height="20" rx="6" fill="#e0e5ec"
        stroke="#a3b1c6" stroke-width="0.6"/>
    </svg>`,
    vars: {
      "--bg":            "#e0e5ec",
      "--bg-2":          "#cdd5e0",
      "--ink":           "#3a4359",
      "--ink-dim":       "rgba(58,67,89,.62)",
      "--ink-mute":      "rgba(58,67,89,.38)",
      "--accent":        "#5e72a3",
      "--accent-2":      "#8b5fb0",
      "--accent-soft":   "rgba(94,114,163,.20)",
      "--panel-bg":      "#e0e5ec",
      "--panel-border":  "rgba(255,255,255,.55)",
      "--panel-radius":  "22px",
      "--btn-radius":    "999px",
      "--shadow":        "8px 8px 16px #a3b1c6, -8px -8px 16px #ffffff",
      "--inset":         "inset 4px 4px 8px #a3b1c6, inset -4px -4px 8px #ffffff",
      "--blur":          "blur(0px)",
      "--font":          "system-ui, sans-serif",
      "--mono":          "ui-monospace, Menlo, monospace",
      "--is-flat":       "0",
      "--is-frosted":    "0",
    },
  },

  {
    id: "brutal",
    name: "Brutalism",
    desc: "Thick borders, hard shadows, monospace, no blur",
    swatch: `<svg viewBox="0 0 32 32" width="22" height="22">
      <rect x="3" y="3" width="22" height="22" fill="#ffeb3b" stroke="#000" stroke-width="3"/>
      <rect x="9" y="9" width="20" height="20" fill="#ff5252" stroke="#000" stroke-width="3"/>
    </svg>`,
    vars: {
      "--bg":            "#f5e9d0",
      "--bg-2":          "#ebd9b0",
      "--ink":           "#0a0a0a",
      "--ink-dim":       "rgba(10,10,10,.65)",
      "--ink-mute":      "rgba(10,10,10,.40)",
      "--accent":        "#ff5252",
      "--accent-2":      "#ffeb3b",
      "--accent-soft":   "rgba(255,82,82,.20)",
      "--panel-bg":      "#f5e9d0",
      "--panel-border":  "#0a0a0a",
      "--panel-radius":  "0px",
      "--btn-radius":    "0px",
      "--shadow":        "6px 6px 0 #0a0a0a",
      "--inset":         "inset 0 0 0 #0a0a0a",
      "--blur":          "blur(0px)",
      "--font":          "ui-monospace, Menlo, Consolas, monospace",
      "--mono":          "ui-monospace, Menlo, monospace",
      "--is-flat":       "1",
      "--is-frosted":    "0",
    },
  },

  {
    id: "soft",
    name: "Soft Pastel",
    desc: "Rounded, soft shadows, pastel gradients",
    swatch: `<svg viewBox="0 0 32 32" width="22" height="22">
      <defs>
        <linearGradient id="p1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#ffd1dc"/><stop offset="1" stop-color="#c5b6ff"/>
        </linearGradient>
      </defs>
      <rect x="3" y="3" width="26" height="26" rx="13" fill="url(#p1)"/>
    </svg>`,
    vars: {
      "--bg":            "#fdf6f9",
      "--bg-2":          "#f3e7ee",
      "--ink":           "#3d2a3a",
      "--ink-dim":       "rgba(61,42,58,.62)",
      "--ink-mute":      "rgba(61,42,58,.38)",
      "--accent":        "#ff8db4",
      "--accent-2":      "#a08fff",
      "--accent-soft":   "rgba(255,141,180,.18)",
      "--panel-bg":      "#ffffff",
      "--panel-border":  "rgba(255,141,180,.32)",
      "--panel-radius":  "24px",
      "--btn-radius":    "999px",
      "--shadow":        "0 8px 28px rgba(255,141,180,.22)",
      "--inset":         "inset 0 1px 0 rgba(255,255,255,.7)",
      "--blur":          "blur(0px)",
      "--font":          "system-ui, -apple-system, sans-serif",
      "--mono":          "ui-monospace, Menlo, monospace",
      "--is-flat":       "0",
      "--is-frosted":    "0",
    },
  },

  {
    id: "cyber",
    name: "Cyberpunk",
    desc: "Neon glow, scanlines, monospace, dark",
    swatch: `<svg viewBox="0 0 32 32" width="22" height="22">
      <rect x="3" y="3" width="26" height="26" fill="#0a0014" stroke="#ff2bd6" stroke-width="2"/>
      <line x1="3" y1="11" x2="29" y2="11" stroke="#00f0ff" stroke-width="1.2"/>
      <line x1="3" y1="19" x2="29" y2="19" stroke="#00f0ff" stroke-width="1.2"/>
      <text x="16" y="22" text-anchor="middle" font-size="6" fill="#00f0ff" font-family="monospace">_>_</text>
    </svg>`,
    vars: {
      "--bg":            "#06000f",
      "--bg-2":          "#0e0220",
      "--ink":           "#e8f7ff",
      "--ink-dim":       "rgba(232,247,255,.62)",
      "--ink-mute":      "rgba(232,247,255,.38)",
      "--accent":        "#00f0ff",
      "--accent-2":      "#ff2bd6",
      "--accent-soft":   "rgba(0,240,255,.18)",
      "--panel-bg":      "rgba(20,0,40,.55)",
      "--panel-border":  "rgba(0,240,255,.45)",
      "--panel-radius":  "4px",
      "--btn-radius":    "2px",
      "--shadow":        "0 0 18px rgba(0,240,255,.35), 0 0 32px rgba(255,43,214,.18)",
      "--inset":         "inset 0 0 0 rgba(0,240,255,.2)",
      "--blur":          "blur(0px)",
      "--font":          "ui-monospace, Menlo, Consolas, monospace",
      "--mono":          "ui-monospace, Menlo, monospace",
      "--is-flat":       "1",
      "--is-frosted":    "0",
    },
  },

  {
    id: "terminal",
    name: "Terminal",
    desc: "Black bg, green/amber text, ASCII borders, no chrome",
    swatch: `<svg viewBox="0 0 32 32" width="22" height="22">
      <rect x="2" y="2" width="28" height="28" fill="#000" stroke="#39ff14" stroke-width="1.4"/>
      <text x="6" y="20" font-size="9" fill="#39ff14" font-family="monospace">&gt;_</text>
    </svg>`,
    vars: {
      "--bg":            "#000000",
      "--bg-2":          "#0a0a0a",
      "--ink":           "#39ff14",
      "--ink-dim":       "rgba(57,255,20,.62)",
      "--ink-mute":      "rgba(57,255,20,.38)",
      "--accent":        "#39ff14",
      "--accent-2":      "#ffb000",
      "--accent-soft":   "rgba(57,255,20,.15)",
      "--panel-bg":      "#000000",
      "--panel-border":  "#39ff14",
      "--panel-radius":  "0px",
      "--btn-radius":    "0px",
      "--shadow":        "0 0 0 #000",
      "--inset":         "inset 0 0 0 #000",
      "--blur":          "blur(0px)",
      "--font":          "ui-monospace, Menlo, Consolas, monospace",
      "--mono":          "ui-monospace, Menlo, monospace",
      "--is-flat":       "1",
      "--is-frosted":    "0",
    },
  },
];

export function findTheme(id) {
  return THEMES.find((t) => t.id === id) || THEMES[0];
}

/**
 * Apply a theme by id. Sets each CSS variable on :root and adds the
 * theme id as a class on <html> for any theme-specific overrides.
 */
export function applyTheme(id) {
  const t = findTheme(id);
  const root = document.documentElement;
  root.classList.remove(...THEMES.map((x) => `theme-${x.id}`));
  root.classList.add(`theme-${t.id}`);
  for (const [k, v] of Object.entries(t.vars)) {
    root.style.setProperty(k, v);
  }
  try { localStorage.setItem("lgs.theme", t.id); } catch (_) {}
  return t;
}

/** Restore the previously chosen theme (if any). */
export function restoreTheme() {
  let id = null;
  try { id = localStorage.getItem("lgs.theme"); } catch (_) {}
  return applyTheme(id || "glass");
}
