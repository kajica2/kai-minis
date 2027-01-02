# Kinetic Affirmations — KAI Minis

Eight browser-based modes: Kinetic Field, Gentle Word Field, Thought Reframing, Mindful Observation, Somatic Breathing, Word Storm, Text Focus, and Mindful Journaling. Includes word-list presets and local keyword extraction, saved reading text, session settings and optional generated noise/binaural tones/spoken words.

This public edition replaces rapid single-frame flashes with visible, slow accents and honors reduced-motion preferences. Spoken prompts use a local device voice only; they are optional. This is a creative experience, not medical care or a guaranteed effect.

Custom presets, saved text and journals use unencrypted browser storage under app-specific keys. No user data is migrated or sent to a server. Clear browser site data to remove stored entries; use caution on shared devices.

## Build
- npm ci
- npm run build
- copy dist files into the parent published directory, removing old hashed assets.
- Backend and API keys are not required.

Source adapted from Kai Djuric’s Affirmations project with authorization.

## Word motion and sources

See [Word motion and vocabulary](WORD-MOTION.md) for the timing controls, 24 built-in collections, importing personal text and research sources. Kinetic Field, Gentle Word Field, Mindful Observation, Word Storm and Thought Reframing share one library and motion engine.

## Studio workflow

- Start 3 minutes runs Calm Reflection silently. Customize opens Kinetic Field. Choose any mode and use Add stage to combine it with other modes. A continuous stage requires manual advance.
- Use the Library to load a profile or favorite. Closing the builder hides the draft. Clear draft removes it. Uncommitted drafts live in memory until reload. Journal sessions wait at expiry so writing can be saved.
- Style studio controls the five word modes. Word Storm and Mindful Observation use a smaller set of controls. Save as default persists the style. Locks apply to mutation, and undo steps back through mutations. System reduced motion overrides field animation.
- During playback, move the pointer or tap to restore controls. Keyboard shortcuts include Space for pause, M for mute, H for hide and F for fullscreen. Focused buttons use Space for activation.
- Settings → Audio enables individual layers. Aurora is an original Sound instrumental edited into a 30-second loop. Generated ambience is synthesized. Spoken prompts need a local voice. Recording needs microphone permission and a secure browser context. Audio sources reset on exit and stay out of profiles.
- Settings → Export renders the current word field. Downloads are silent. Video formats depend on MediaRecorder support. Transparent export is PNG only. Keep the browser foregrounded while recording. Use JSON to move sessions between devices. JSON includes entered stage text and style, excludes journal entries, audio and browser history. Only import trusted profiles. Maximum import size is 2 MB.
- Storage is local to the origin. Personal files and drafts do not migrate between a portable copy and the website.

## Verification and packaging

Run npm ci, npm run typecheck and npm run build in this directory. Replace the parent index.html, aurora.mp3 and assets with the corresponding dist output as a unit. Keep this source directory and the parent notices. Run npm run offline to generate a portable kinetic-offline.html in this folder.

Run `npm run test:words` on Node 24 for the word engine tests. For automated browser checks, serve the repository root locally on a loopback port. Set URL to the full served path ending in /tools/kinetic-affirmations/ and CHROME to your local Chromium executable. Run npm test from this directory. FAST=1 skips media encoding. If ffprobe is installed the full test checks video frame counts and timestamps. The tests use a temporary browser context and write screenshots and downloads to a fresh system temporary folder. No live data is required.

## Guided practice

Choose **Guided practice** to try a specific situation, **Quiet minute** for a silent pause or **Start 3 minutes** for the original Calm Reflection. [Guided practice](GUIDED-PRACTICE.md) covers the eight examples, privacy choices, reusable modules and pilot checks.

With the same URL and CHROME settings used by the main suite, run `npm run test:guided` on Node 24. To test the standalone build, run `npm run offline` followed by `OFFLINE=kinetic-offline.html npm run test:guided`. The offline test serves the single file from a synthetic local address with the browser offline. Browser rules for opening a local file directly can differ.
