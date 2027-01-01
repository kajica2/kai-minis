# Sonic Weaver — KAI Minis source

Run `npm ci` and `npm run build` in this directory. The static build is in `dist/`. Serve it over HTTP(S); WebGL and Web Audio depend on browser support. No API key is required.

Original project: https://github.com/kajica2/sonic-weaver.

## Record a soundscape

Start at least one sound layer, select **Record soundscape**, then **Stop recording**. Preview the completed take or download it in the browser's supported audio container (WebM/Opus, MPEG-4/M4A or Ogg). The recorder taps the existing mix after the compressor and master gain; it never requests the microphone or uploads audio. Stop the live layers before previewing if you want to hear only the recording. Download before replacing a take or closing the page.

Run `npm run test:recording` after installing Chromium with `npx playwright install chromium`. The tests target the checked-in deployment at `/tools/sonic-weaver/`, validate actual decoded synthetic stereo audio and downloaded format, test repeated takes and check desktop/mobile layout. Safari's exact codec availability is browser-dependent; the recorder negotiates a supported format.

## Still & In Motion

The new original collection is separate from local saved soundscapes and existing listening sessions. Four continuous presets (Copper Floor, Glass Suspension, Paper Rain, Soft Machinery) and eight evolving studies (Tidal Copper, Glass Tide, Subterranean, Silt Current, Lantern Circuit, Silver Fog, Distant Relay, Night Estuary) use the existing oscillator/pulse/filtered-noise engine. Pick one and explicitly play; nothing starts automatically. Static studies continue until stopped. Evolving studies sweep through four hand-authored frames over 60–120 seconds with smoothstep interpolation, then stop. Browser-local random noise remains procedural; the parameter progression is deterministic.

Switching preset replaces the current mix. Editing an individual generator stops the preset automation and keeps the current settings for manual use. All sounds remain recordable through the existing internal mix recorder. Start at low playback volume; these are creative sound experiments, not treatment.

Browser CI includes all twelve IDs, duration and bounds checks, observed native AudioParam targets, audible decoded stereo evolving takes, switch/stop/auto-stop/manual-takeover and all original recorder regressions on both desktop and mobile-sized Chromium.
