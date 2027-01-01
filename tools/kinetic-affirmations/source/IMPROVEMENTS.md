# Kinetic Affirmations release plan

Keep the current URL, eight modes, offline processing, existing storage keys and opt-in sound. Ship source and relative-path static output together. Keep private text out of automatic history and exports.

1. **Entry and setup** — Give first-time visitors a silent, one-click three-minute experience, intent shortcuts, accessible mode art, a quiet preview option, shorter timers and editable offline prompts. Verify every mode can be entered and exited on desktop and phone widths.
2. **Typography** — Share a measured canvas layout between playback and exports. Reserve the center, limit repeats, keep motion inside cells, support long text, themes, locks, mutation and undo. Respect reduced motion regardless of style.
3. **Playback** — Centralize timing, pause, exit, restart, mute, keyboard and fullscreen. Preserve unsaved journal text when time expires. Keep the optional introduction outside the session clock.
4. **Composition** — Build timed sequences from existing setup forms, allow duplication, reorder and removal, save named profiles locally and validate imported data. Never persist personal drafts automatically.
5. **Sound** — Separate noise, stereo tones, local voice and personal audio. Start quiet, release microphone tracks and stop sound on pause or exit.
6. **Output** — Provide local image, animation, video, print and portable session exports. Label supported formats, silent recordings and limits.
7. **Release gate** — Type-check, build, exercise the published directory at its nested URL, test mobile sizing, timers, storage, motion and downloads. Document remaining hardware checks. Review before publishing. Roll back by reverting the release commit including hashed assets.

## Implementation record

| Step | Delivered | Verification |
| --- | --- | --- |
| Entry | Intent shortcuts, illustrated mode cards, 30-second to 180-minute timers, continuous playback, optional introduction, English and Serbian prompts | Opened all eight modes at 375 × 812 and 1280 × 812 |
| Typography | Measured center area, bounded cell movement, adaptive repetition, ten themes and ten motion options, mutation locks and undo | Inspected desktop and narrow screenshots, exercised mutation and undo, compared reduced-motion frames |
| Playback | Shared timer, transport, fullscreen, favorites and quiet start | Verified pause freezes time, one-minute breathing survives the original cutoff and ends on schedule, journal draft survives expiry |
| Composition | Stage builder, templates, local profiles and JSON | Played a sequence, reordered, duplicated, removed and transferred stages through JSON |
| Audio | Synthesized ambience, stereo tones, local speech, original Aurora loop, file and microphone support | Auditioned original and edited loop, verified local asset load and mute control |
| Output | Square, portrait, story, landscape and custom sizes, stills, silent animations, video, print and text | Downloaded and probed PNG, GIF, WebM and MP4 in Chromium |
| Packaging | Vite Pages build, self-contained HTML generator, smoke suite | TypeScript and production build passed, tested nested Pages path locally |

## Remaining release checks

1. On iPhone Safari and Android Chrome, test first audio activation, recording permission denial, a local voice if available, fullscreen fallback, backgrounding, print and a portrait video download. Physical-device playback and microphone capture require a real-device check.
2. Review the branch before deployment. Verify the deployed HTML points to the matching hashed assets, that optional Aurora plays, and that older saved lists and journal entries remain available under the same origin.
3. Collect feedback on time to first session, reading comfort and finding the builder. Avoid collecting entered words, journal content or recordings.

## Scope decisions

The field and export renderer use two-dimensional motion. Orbit and Galaxy are contained within cells to preserve reading space. They do not implement a 3D scene. The builder stores one field style per profile. The mixer stays opt-in and personal recordings are session-only. Animation and video downloads are silent, fixed-duration clips. No backend, accounts, cloud sync or analytics were added.
