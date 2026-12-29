// icons.js
// Centralized Lucide-style icon library. All icons are 24x24
// outline SVGs with stroke=currentColor, stroke-width=2,
// fill=none, matching Lucide defaults. Using inline SVGs (not
// the Lucide webfont) keeps the app single-file / no-network.

const _wrap = (inner) =>
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';

export const ICONS = {
  // Navigation / controls
  settings:   _wrap('<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>'),

  // Camera / capture
  camera:        _wrap('<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>'),
  cameraRotate:  _wrap('<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/><path d="M21 8l-2-2m2 2l-2 2m2-2h-4"/>'),
  flip:          _wrap('<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/><path d="M16 6l1.5-1.5L19 6M17.5 4.5V8"/>'),
  crop:          _wrap('<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>'),
  record:        _wrap('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4" fill="currentColor"/>'),
  stop:          _wrap('<rect x="5" y="5" width="14" height="14" rx="1.5" fill="currentColor"/>'),
  aperture:      _wrap('<circle cx="12" cy="12" r="9"/><path d="M14.31 8L20.05 17.94"/><path d="M9.69 8h11.48"/><path d="M7.38 12l5.74-9.94"/><path d="M9.69 16L3.95 6.06"/><path d="M14.31 16H2.83"/><path d="M16.62 12L10.88 21.94"/>'),
  scan:          _wrap('<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10"/>'),
  refresh:       _wrap('<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M3 21v-5h5"/>'),

  // Playback / file
  play:          _wrap('<polygon points="6 4 20 12 6 20 6 4" fill="currentColor"/>'),
  download:      _wrap('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>'),
  upload:        _wrap('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>'),
  share:         _wrap('<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/>'),
  trash:         _wrap('<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>'),

  // Close / back
  x:             _wrap('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>'),
  chevronLeft:   _wrap('<polyline points="15 18 9 12 15 6"/>'),
  chevronRight:  _wrap('<polyline points="9 18 15 12 9 6"/>'),
  chevronDown:   _wrap('<polyline points="6 9 12 15 18 9"/>'),
  chevronUp:     _wrap('<polyline points="18 15 12 9 6 15"/>'),
  arrowLeft:     _wrap('<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>'),
  layers:        _wrap('<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>'),
  eyedropper:    _wrap('<path d="M2 22l1-5 11-11 4 4-11 11-5 1z"/><path d="M14 6l4-4 4 4-4 4-4-4z"/><path d="M3 21h6"/>'),

  // Overlays
  mapPin:        _wrap('<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>'),
  video:         _wrap('<path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>'),
  film:          _wrap('<rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="2" y1="7" x2="7" y2="7"/><line x1="2" y1="17" x2="7" y2="17"/><line x1="17" y1="17" x2="22" y2="17"/><line x1="17" y1="7" x2="22" y2="7"/>'),
  compass:       _wrap('<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>'),
  waves:         _wrap('<path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>'),

  // Right-rail action icons
  rotate:        _wrap('<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>'),
  mirror:        _wrap('<line x1="12" y1="3" x2="12" y2="21" stroke-dasharray="2 2"/><rect x="3" y="6" width="7" height="12" rx="1"/><rect x="14" y="6" width="7" height="12" rx="1"/><path d="M7 6v12M17 6v12"/>'),
  split:         _wrap('<rect x="4" y="3" width="6" height="18" rx="1.5"/><rect x="14" y="3" width="6" height="18" rx="1.5"/><line x1="10" y1="12" x2="14" y2="12"/><path d="M12 9l-2 3 2 3 2-3z"/>'),
  intensity:     _wrap('<circle cx="12" cy="12" r="9"/><path d="M12 3v9h9" fill="currentColor" opacity=".25"/><circle cx="12" cy="12" r="2" fill="currentColor"/>'),
  vibrate:       _wrap('<rect x="10" y="2" width="4" height="20" rx="1"/><line x1="3" y1="8" x2="7" y2="8"/><line x1="3" y1="16" x2="7" y2="16"/><line x1="17" y1="8" x2="21" y2="8"/><line x1="17" y1="16" x2="21" y2="16"/>'),
  sliders:       _wrap('<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>'),
  eye:           _wrap('<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>'),
  palette:       _wrap('<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>'),
  sparkles:      _wrap('<path d="M12 3l1.9 5.8L20 10.5l-6.1 1.7L12 18l-1.9-5.8L4 10.5l6.1-1.7z"/><path d="M19 4l.7 1.8L21 6.5l-1.3.7L19 9l-.7-1.8L17 6.5l1.3-.7z"/>'),

  // Random FX: a spark + a dice face, hinting at "randomize effects".
  randomFx:      _wrap('<path d="M14 3l1 3.2 3.2 1-3.2 1L14 11.4l-1-3.2-3.2-1 3.2-1z"/><path d="M19.5 11l.6 1.7 1.7.6-1.7.6-.6 1.7-1.7-.6 1.7-.6z"/><rect x="3" y="13" width="11" height="9" rx="1.5"/><circle cx="6" cy="16" r=".8" fill="currentColor"/><circle cx="11" cy="19" r=".8" fill="currentColor"/>'),
  image:         _wrap('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/>'),

  // 3-dot / more
  more:          _wrap('<circle cx="6" cy="12" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="18" cy="12" r="1.5" fill="currentColor"/>'),

  // Effect icons (mixer.js row 1)
  posterize:     _wrap('<rect x="3" y="3"  width="18" height="3" fill="currentColor"/><rect x="3" y="10" width="13" height="3" fill="currentColor" opacity=".7"/><rect x="3" y="17" width="8"  height="3" fill="currentColor" opacity=".45"/>'),
  solarize:      _wrap('<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 3 a9 9 0 0 1 0 18 z" fill="currentColor"/>'),
  invert:        _wrap('<polygon points="12,3 21,18 3,18" fill="currentColor"/><polygon points="12,21 21,6 3,6" fill="none" stroke="currentColor" stroke-width="1.6"/>'),
  threshold:     _wrap('<rect x="3" y="4" width="8" height="16" fill="currentColor"/><rect x="13" y="4" width="8" height="16" fill="currentColor" opacity=".3"/><line x1="12" y1="2" x2="12" y2="22" stroke="currentColor" stroke-width="0.8"/>'),
  channelMix:    _wrap('<rect x="4"   y="9" width="3" height="11" fill="currentColor"/><rect x="10.5" y="4" width="3" height="16" fill="currentColor" opacity=".7"/><rect x="17"  y="13" width="3" height="7"  fill="currentColor" opacity=".45"/>'),

  // Blend icons (mixer.js row 2)
  blendNormal:   _wrap('<rect x="3" y="3" width="18" height="18" rx="2.5" fill="currentColor"/>'),
  blendMultiply: _wrap('<circle cx="9" cy="9" r="6" fill="currentColor"/><circle cx="15" cy="15" r="6" fill="currentColor" opacity=".6"/>'),
  blendAdditive: _wrap('<line x1="12" y1="3" x2="12" y2="21"/><line x1="3" y1="12" x2="21" y2="12"/>'),
  blendSubtract: _wrap('<line x1="3" y1="12" x2="21" y2="12"/>'),
  blendHard:     _wrap('<path d="M4 20 L20 4 L20 20 Z" fill="currentColor"/><path d="M4 4 L20 4 L4 20 Z" fill="none" stroke="currentColor" stroke-width="1.6"/>'),
  blendDiff:     _wrap('<circle cx="9" cy="12" r="6" fill="currentColor"/><circle cx="15" cy="12" r="6" fill="none" stroke="currentColor" stroke-width="1.6"/>'),
};

/**
 * Convenience: returns an SVG string at the given size.
 * Most icons are authored at 24×24 — pass size to scale.
 */
export function icon(name, size = 22) {
  const raw = ICONS[name];
  if (!raw) return "";
  return raw.replace('width="22" height="22"', `width="${size}" height="${size}"`);
}
