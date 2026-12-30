# Third-party dependencies

The browser snapshots retain their existing embedded notices. No claim is made that Kai owns third-party dependencies.

- BeatCanvas public MP4 bundle `tools/beatcanvas/vendor/finalize-mp4.js` includes Mediabunny and its AAC encoder (version 1.66.4 as recorded in the authorized original project). The bundled MPL notices are retained; the exact upstream package source and license can be obtained at [mediabunny@1.66.4](https://www.npmjs.com/package/mediabunny/v/1.66.4) and [@mediabunny/aac-encoder@1.66.4](https://www.npmjs.com/package/@mediabunny/aac-encoder/v/1.66.4). See [Mozilla Public License 2.0](https://www.mozilla.org/MPL/2.0/).
- Forma embeds Three.js and font license notices for Space Grotesk, IBM Plex Mono, Press Start 2P and Silkscreen, as noted in its [source README](tools/surface-studies/source/README.md). Exact dependencies are pinned by the source lockfile.
- MakuMusica links to Google Fonts as in the original public app.

- New Vite tools include installed dependency notices in their individual THIRD-PARTY-NOTICES.txt and lockfiles in their source directories. Artist’s Script contains study summaries and procedural demonstrations rather than scans of books or artworks.
- Sirenic Engine uses unmodified [lamejs 1.2.1](https://www.npmjs.com/package/lamejs/v/1.2.1) as a separately loaded LGPL encoder; see [LAME](https://lame.sourceforge.io/), source at [zhuker/lamejs](https://github.com/zhuker/lamejs) and the vendor notice.
- Extrude3D and The Artist’s Script retain Google Fonts stylesheet links (system fallback).

- Kinetic Affirmations uses bundled React, React DOM and locally compiled Tailwind CSS; see [dependency notices](tools/kinetic-affirmations/THIRD-PARTY-NOTICES.txt) and the source lockfile. No AI Studio API credentials, external scripts, or media files are included.

- Astro-Vysio uses the existing MIT-licensed public source, with [dependency notices](tools/astro-vysio/THIRD-PARTY-NOTICES.txt) and exact source/build reference. Runtime FFmpeg WASM is fetched separately from the pinned upstream CDN, not redistributed here.
