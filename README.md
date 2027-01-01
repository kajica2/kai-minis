# KAI Minis

One public GitHub Pages hub and tool directory for Kai Djuric’s browser-based mini apps. The directory deliberately contains only the existing public client resources, plus demo assets already part of Kai’s public BeatCanvas app accessed from the authorized BeatCanvas project. No account data, credentials, paid product libraries or original deployment secrets are migrated. Sonic Weaver, Sirenic Engine and Kinetic Affirmations source was explicitly authorized for this public repository. Existing hosted apps remain available.

## Directory

| Tool | Local entry | Original hosted version | Scope |
|---|---|---|---|
| BeatCanvas | [./tools/beatcanvas/](./tools/beatcanvas/) | [Original](https://beatcanvas-studio.tamepapaya1.chatgpt.site/) | Public client v6 with image background support plus existing demo files from Kai’s authorized BeatCanvas GitHub repository. |
| UNMASK | [./tools/unmask/](./tools/unmask/) | [Original](https://kai-unmask-studio.tamepapaya1.chatgpt.site/) | Public client v2 and its reference image. Browser-local editor. |
| RhythmCanvas | [./tools/rhythmcanvas/](./tools/rhythmcanvas/) | [Original](https://learn-music-with-kai.tamepapaya1.chatgpt.site/rhythm.html) | Public Rhythm Echo lesson from Learn Music with Kai v2. Back to full course links to hosted original. |
| Toneprint | [./toneprint/](./toneprint/) | [Original](https://kajica2.github.io/kai-minis/toneprint/) | Already in this repository; unchanged. |
| KAI + KAY Mixers | [./tools/prompt-mixers/](./tools/prompt-mixers/) | [Original](https://kajica2.github.io/prompt-mixers/) | Public free edition only; no paid prompt libraries copied. |
| Surface Studies / Forma | [./tools/surface-studies/](./tools/surface-studies/) | [Original](https://kai-surface-studies.tamepapaya1.chatgpt.site/) | Public self-contained browser build v3 and publicly distributed editable visual source. Original complete archive remains on original host. |
| MakuMusica | [./tools/makumusica/](./tools/makumusica/) | [Original](https://makumusica-practice-studio.tamepapaya1.chatgpt.site/) | Public client v6; practice/library/local drafts portable. Account and shared forum require hosted original. Local storage does not migrate. |
| Seven-step player | [./#box](./#box) | [Original](https://kajica2.github.io/kai-minis/#box) | Already in root index and player.js; unchanged. |
| Free scores | [https://kajica2.github.io/music-editions/](https://kajica2.github.io/music-editions/) | [Original](https://kajica2.github.io/music-editions/) | Canonical public score library remains separate; avoids duplicating PDFs. |
| Liquid Glass | [./tools/liquid-glass/](./tools/liquid-glass/) | [Original](https://github.com/kajica2/flexible-smart-videomaker) | Live webcam effects, uploaded-video input and recording. WebGL2 and media permissions required. |
| Image to 3D | [./tools/image-to-3d/](./tools/image-to-3d/) | [Original](https://github.com/kajica2/image-to-3d) + [LithoGen](https://github.com/kajica2/image-to-3ds) | Extrude3D (silhouette STL/SVG) and LithoGen (height-map relief STL) share one launch page and mode navigation. |
| The Artist’s Script | [./tools/artists-script/](./tools/artists-script/) | [Original](https://github.com/kajica2/The-artist-script) | Independent summaries and original procedural demonstrations; no book scans or reproduced artwork. Editorial fact checking is still recommended. |
| Sonic Weaver | [./tools/sonic-weaver/](./tools/sonic-weaver/) | [Original](https://github.com/kajica2/sonic-weaver) | Browser Web Audio, local presets, 12 original static/evolving soundscapes and internal mix recording/export; not a medical tool. |
| Sirenic Engine | [./tools/sirenic-engine/](./tools/sirenic-engine/) | [Original](https://github.com/kajica2/sound-creator) | Browser Web Audio, stochastic controls, date-cycle modulation and local MP3 recording. |
| Kinetic Affirmations | [./tools/kinetic-affirmations/](./tools/kinetic-affirmations/) | [Original](https://github.com/kajica2/affirmations) | Eight typography and reflection modes, paced reading, optional local sound and browser-local journaling. Reviewed source publicly distributed with authorization; original repository remains private. |
| Media Merger | [./tools/media-merger/](./tools/media-merger/) | New browser edition | Video sequence recording with optional soundtrack; audio sequence/mix and stereo WAV; local-only. |
| Shader Arsenal · Audio Demo | [./tools/shader-arsenal/](./tools/shader-arsenal/) | [Original public source](https://github.com/kajica2/shader-arsenal) | Standalone WebGL2 audio demo; 27 existing self-contained presets. Server library not copied. |
| Astro-Vysio | [./tools/astro-vysio/](./tools/astro-vysio/) | [Original public source](https://github.com/kajica2/Astro-vyzor-main) | MIT-licensed original browser visualizer and 720p demo; local media, simulated cosmic modulation. AI Remix disabled; MP4 export unverified. |

## Run locally

Serve the repository root using a static HTTP server (e.g. `python3 -m http.server 8000`), then open http://localhost:8000/. Browser media devices may require HTTPS or localhost. BeatCanvas MP4 export depends on WebCodecs availability. Surface Studies editable source is in `tools/surface-studies/source` (see its README). MakuMusica shared forum/account remain on the existing service; local practice/export data stays per browser origin. The free score library is a canonical external link, not a second copy.

## Updating

Use a branch-first PR. Review changes and provenance, ensure all referenced assets are present and test the actual hosted path before publishing. Do not delete original repositories or change their sharing settings. Preserve existing public `/toneprint/` and root rhythm URLs.

See [tools.json](tools.json) for the machine-readable inventory and [THIRD_PARTY.md](THIRD_PARTY.md) for dependency notices.

## New tool builds

Liquid Glass is dependency-free ES modules. For the other apps, enter the corresponding `source/` directory, run `npm ci` then `npm run build`, and copy the generated dist files into its parent directory (retain source and notices; remove stale hashed assets). Image to 3D has two independently editable source trees at `tools/image-to-3d/extrude/source` and `tools/image-to-3d/relief/source`. The browser outputs use relative paths for GitHub Pages. No Gemini API key is used.

Kinetic Affirmations stores saved presets, reading texts and journals in unencrypted app-prefixed browser storage. It does not migrate existing user data. Avoid entering sensitive details on shared devices.
