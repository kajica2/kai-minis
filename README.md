# KAI Minis

One public GitHub Pages hub and tool directory for Kai Djuric’s browser-based mini apps. The directory deliberately contains only the existing public client resources, plus demo assets already part of Kai’s public BeatCanvas app accessed from the authorized BeatCanvas project. No account data, credentials, private repositories, paid product libraries, or deployment configuration are migrated. Existing hosted apps remain available.

## Directory

| Tool | Local entry | Original hosted version | Scope |
|---|---|---|---|
| BeatCanvas | [./tools/beatcanvas/](./tools/beatcanvas/) | [Original](https://beatcanvas-studio.tamepapaya1.chatgpt.site/) | Public client v5 plus existing demo files from Kai’s authorized BeatCanvas GitHub repository. |
| UNMASK | [./tools/unmask/](./tools/unmask/) | [Original](https://kai-unmask-studio.tamepapaya1.chatgpt.site/) | Public client v2 and its reference image. Browser-local editor. |
| RhythmCanvas | [./tools/rhythmcanvas/](./tools/rhythmcanvas/) | [Original](https://learn-music-with-kai.tamepapaya1.chatgpt.site/rhythm.html) | Public Rhythm Echo lesson from Learn Music with Kai v2. Back to full course links to hosted original. |
| Toneprint | [./toneprint/](./toneprint/) | [Original](https://kajica2.github.io/kai-minis/toneprint/) | Already in this repository; unchanged. |
| KAI + KAY Mixers | [./tools/prompt-mixers/](./tools/prompt-mixers/) | [Original](https://kajica2.github.io/prompt-mixers/) | Public free edition only; no paid prompt libraries copied. |
| Surface Studies / Forma | [./tools/surface-studies/](./tools/surface-studies/) | [Original](https://kai-surface-studies.tamepapaya1.chatgpt.site/) | Public self-contained browser build v3 and publicly distributed editable visual source. Original complete archive remains on original host. |
| MakuMusica | [./tools/makumusica/](./tools/makumusica/) | [Original](https://makumusica-practice-studio.tamepapaya1.chatgpt.site/) | Public client v6; practice/library/local drafts portable. Account and shared forum require hosted original. Local storage does not migrate. |
| Seven-step player | [./#box](./#box) | [Original](https://kajica2.github.io/kai-minis/#box) | Already in root index and player.js; unchanged. |
| Free scores | [https://kajica2.github.io/music-editions/](https://kajica2.github.io/music-editions/) | [Original](https://kajica2.github.io/music-editions/) | Canonical public score library remains separate; avoids duplicating PDFs. |


## Run locally

Serve the repository root using a static HTTP server (e.g. `python3 -m http.server 8000`), then open http://localhost:8000/. Browser media devices may require HTTPS or localhost. BeatCanvas MP4 export depends on WebCodecs availability. Surface Studies editable source is in `tools/surface-studies/source` (see its README). MakuMusica shared forum/account remain on the existing service; local practice/export data stays per browser origin. The free score library is a canonical external link, not a second copy.

## Updating

Use a branch-first PR. Review changes and provenance, ensure all referenced assets are present and test the actual hosted path before publishing. Do not delete original repositories or change their sharing settings. Preserve existing public `/toneprint/` and root rhythm URLs.

See [tools.json](tools.json) for the machine-readable inventory and [THIRD_PARTY.md](THIRD_PARTY.md) for dependency notices.
