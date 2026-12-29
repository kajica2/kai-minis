// recorder.js
// MediaRecorder wrapper for the WebGL canvas (post-shader) + mic audio.
//
// Cross-platform notes (this is the part that's easy to get wrong):
//   - iOS Safari MediaRecorder does NOT reliably mux audio with
//     video. On iOS we skip audio entirely; the recording is
//     video-only with a WebM container.
//   - iOS Safari lacks canvas.captureStream() on WebGL canvases.
//     The 2D-canvas + drawImage fallback handles that.
//   - On all platforms we acquire the audio track via a fresh
//     getUserMedia call, NOT by reusing the live preview's audio
//     track. Reusing the live track causes "audio cuts out halfway"
//     because the live track is owned by another consumer.
//   - We add the audio track to the recorder's stream AFTER start(),
//     so the recorder's first dataavailable event includes both
//     audio and video in the same recording window. This is the
//     trick that fixes the "first 1-2 seconds are silent" symptom
//     some browsers exhibit when audio is added before start().
//   - MIME is selected per platform. iOS gets video/mp4 or
//     video/webm only (no audio codecs). Desktop Chrome/Edge gets
//     MP4+H264+AAC first, then WebM+VP9+Opus.

const MIME_CANDIDATES_BY_PLATFORM = {
  // Desktop & Android Chrome/Edge: prefer MP4 with H.264 + AAC.
  desktop: [
    "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
    "video/mp4;codecs=avc1.42E01F,mp4a.40.2",
    "video/mp4;codecs=avc1.4D401E,mp4a.40.2",
    "video/mp4;codecs=avc1.42E01E",
    "video/mp4",
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
  ],
  // iOS Safari: no audio mux, prefer MP4 then WebM.
  ios: [
    "video/mp4",
    "video/webm;codecs=vp8",
    "video/webm",
  ],
  // Firefox: prefers WebM/VP9 with Opus.
  firefox: [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
  ],
};

function isIOS() {
  if (typeof navigator === "undefined") return false;
  // iPad on iPadOS 13+ reports as Mac, so check for touch + no Mac.
  const ua = navigator.userAgent || "";
  if (/iPad|iPhone|iPod/.test(ua)) return true;
  if (/Mac/.test(ua) && navigator.maxTouchPoints && navigator.maxTouchPoints > 1) return true;
  return false;
}

function isFirefox() {
  return typeof navigator !== "undefined"
    && /firefox|fxios/i.test(navigator.userAgent || "");
}

function pickCandidates() {
  if (isIOS()) return MIME_CANDIDATES_BY_PLATFORM.ios;
  if (isFirefox()) return MIME_CANDIDATES_BY_PLATFORM.firefox;
  return MIME_CANDIDATES_BY_PLATFORM.desktop;
}

export function pickMime() {
  if (typeof MediaRecorder === "undefined") return null;
  if (typeof MediaRecorder.isTypeSupported !== "function") return "";
  for (const m of pickCandidates()) {
    if (MediaRecorder.isTypeSupported(m)) return m;
  }
  return "";
}

export function extensionFor(mime) {
  if (!mime) return "webm";
  if (mime.startsWith("video/mp4")) return "mp4";
  if (mime.startsWith("video/webm")) return "webm";
  return "bin";
}

/**
 * @typedef RecorderResult
 * @property {string}  url      object URL for the recorded blob
 * @property {number}  size     size in bytes
 * @property {string}  mime     actual mime used
 * @property {string}  ext      file extension matching the mime
 * @property {boolean} audio    whether the recording contains audio
 * @property {string}  filename suggested filename with hash
 * @property {string}  hash     short hash for this recording
 */

/**
 * Build a recorder for a given WebGL canvas.
 * @param {HTMLCanvasElement} canvas
 * @param {{
 *   fps?: number,
 *   videoBitsPerSecond?: number,
 *   audioBitsPerSecond?: number,
 *   onTick?: (elapsedMs:number)=>void,
 *   onError?: (err:Error)=>void,
 *   onDiag?: (msg:string, extra?:any)=>void,
 * }} [opts]
 */
export function createRecorder(canvas, opts = {}) {
  const fps = opts.fps ?? 60;
  const videoBitsPerSecond = opts.videoBitsPerSecond ?? 6_000_000;
  const audioBitsPerSecond = opts.audioBitsPerSecond ?? 128_000;
  const onTick = opts.onTick;
  const onError = opts.onError;
  const onDiag = opts.onDiag || (() => {});
  // If the caller already built a processed audio MediaStream
  // (e.g. via Web Audio API chain), hand it in here and we skip
  // the internal getUserMedia.
  const providedAudioStream = opts.audioStream || null;
  const log = (m, x) => { try { onDiag(m, x); } catch (_) {} };

  // iOS gets video-only. Firefox/Chrome/Edge/Safari-desktop all
  // get audio. The user gave mic permission earlier so the second
  // getUserMedia call is fast.
  const allowAudio = !isIOS();
  log("platform", { ios: isIOS(), firefox: isFirefox(), allowAudio });

  let mime = pickMime();
  log("mime", { picked: mime });

  let recorder = null;
  let chunks = [];
  let startTs = 0;
  let tickHandle = 0;
  let stream = null;
  let hasAudioTrack = false;

  // iOS fallback state
  let fallbackCanvas = null;
  let fallbackCtx = null;
  let usingFallback = false;

  // Recorder-owned audio (separate from the live preview's audio)
  let recorderAudioStream = null;

  if (mime === null) {
    return {
      ok: false,
      reason: "MediaRecorder is not supported in this browser.",
      start() { throw new Error(this.reason); },
      stop() {},
      isRecording: false,
      mime: "", ext: "webm",
      get fallbackCanvas() { return null; },
      get isFallback() { return false; },
      get hasAudio() { return false; },
      copyFrame() {},
    };
  }

  function buildStream() {
    // Primary path: capture the WebGL canvas directly.
    if (typeof canvas.captureStream === "function") {
      try {
        const s = canvas.captureStream(fps);
        if (s) return { stream: s, usedFallback: false };
      } catch (e) {
        log("canvas.captureStream threw", String(e));
      }
    }
    // Fallback: hidden 2D canvas, copy each frame, captureStream that.
    const off = document.createElement("canvas");
    off.width = canvas.width;
    off.height = canvas.height;
    off.style.position = "fixed";
    off.style.left = "-99999px";
    off.style.top = "0";
    off.style.pointerEvents = "none";
    document.body.appendChild(off);
    const c2d = off.getContext("2d");
    if (c2d && typeof off.captureStream === "function") {
      const s = off.captureStream(fps);
      fallbackCanvas = off;
      fallbackCtx = c2d;
      return { stream: s, usedFallback: true };
    }
    return { stream: null, usedFallback: false };
  }

  /**
   * Acquire a recorder-owned audio track via a fresh getUserMedia
   * call scoped to the lifetime of the recording. This avoids the
   * "audio cuts out halfway" issue you get when you reuse the
   * live-preview camera's audio track.
   */
  async function acquireRecorderAudio() {
    if (!allowAudio) return null;
    if (recorderAudioStream) return recorderAudioStream;
    // 1) If the caller supplied a pre-built audio stream (e.g. via
    //    Web Audio API chain), use that. The caller is responsible
    //    for stopping the tracks.
    if (providedAudioStream && providedAudioStream.getAudioTracks().length) {
      recorderAudioStream = providedAudioStream;
      log("audio from provided stream", { tracks: recorderAudioStream.getAudioTracks().length });
      return recorderAudioStream;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return null;
    }
    try {
      recorderAudioStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      log("audio acquired", { tracks: recorderAudioStream.getAudioTracks().length });
      return recorderAudioStream;
    } catch (e) {
      log("audio acquire failed", String(e));
      recorderAudioStream = null;
      return null;
    }
  }

  function releaseRecorderAudio() {
    if (!recorderAudioStream) return;
    try {
      for (const t of recorderAudioStream.getTracks()) t.stop();
    } catch (_) {}
    recorderAudioStream = null;
  }

  function copyFrame() {
    if (!usingFallback || !fallbackCtx || !fallbackCanvas) return;
    try {
      fallbackCtx.drawImage(canvas, 0, 0, fallbackCanvas.width, fallbackCanvas.height);
    } catch (_) {}
  }

  async function start() {
    if (recorder) throw new Error("Recorder already running");
    chunks = [];

    // Acquire audio first so it's already flowing when we add it
    // to the MediaStream. We add the audio track BEFORE start()
    // because some browsers (notably Chrome) throw
    // "NotSupportedError: Tracks in MediaStream were added" if you
    // add a track to a stream that the MediaRecorder is already
    // recording.
    const audioStream = await acquireRecorderAudio();
    hasAudioTrack = !!(audioStream && audioStream.getAudioTracks()[0]);

    // Build the video stream
    const built = buildStream();
    if (!built.stream) {
      releaseRecorderAudio();
      throw new Error("canvas.captureStream() is not available in this browser.");
    }
    stream = built.stream;
    usingFallback = built.usedFallback;

    // Merge audio track into the video stream BEFORE constructing
    // the MediaRecorder. This is the supported order.
    if (audioStream) {
      const audioTrack = audioStream.getAudioTracks()[0];
      if (audioTrack && !stream.getAudioTracks().includes(audioTrack)) {
        try {
          stream.addTrack(audioTrack);
          log("audio track added before start");
        } catch (e) {
          log("addTrack failed", String(e));
          hasAudioTrack = false;
        }
      }
    }

    const ctorOpts = { videoBitsPerSecond };
    if (hasAudioTrack) ctorOpts.audioBitsPerSecond = audioBitsPerSecond;
    if (mime) ctorOpts.mimeType = mime;
    try {
      recorder = new MediaRecorder(stream, ctorOpts);
    } catch (e) {
      // Fall back to no-audio if the mime+tracks combo isn't accepted
      log("MediaRecorder ctor failed, retrying video-only", String(e));
      delete ctorOpts.audioBitsPerSecond;
      if (audioStream && audioStream.getAudioTracks()[0]) {
        try { stream.removeTrack(audioStream.getAudioTracks()[0]); } catch (_) {}
        releaseRecorderAudio();
        hasAudioTrack = false;
      }
      recorder = new MediaRecorder(stream, ctorOpts);
    }
    if (!mime) mime = recorder.mimeType || "video/webm";
    log("MediaRecorder created", {
      state: recorder.state,
      mimeType: recorder.mimeType,
      hasAudioTrack,
    });

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    recorder.onerror = (e) => {
      const err = (e && e.error) || new Error("MediaRecorder error");
      log("recorder error", String(err && err.message || err));
      onError && onError(err);
    };
    recorder.onstop = () => {
      if (tickHandle) cancelAnimationFrame(tickHandle);
      tickHandle = 0;
      const type = mime || (chunks[0] && chunks[0].type) || "video/webm";
      const blob = new Blob(chunks, { type });
      const url = URL.createObjectURL(blob);
      recorder._blobUrl = url;
      recorder._blobSize = blob.size;
      recorder._blobType = type;
      recorder._blob = blob;
      // DO NOT clear `chunks` here — the stop() function reads it to
      // build its own result. (Chunks will be reset on the next start().)
      log("recorder stopped", { size: blob.size, type });
    };

    startTs = performance.now();
    // timeslice 250ms for snappy stop and reliable finalisation
    recorder.start(250);

    if (onTick) {
      const tick = () => {
        if (!recorder || recorder.state === "inactive") return;
        onTick(performance.now() - startTs);
        tickHandle = requestAnimationFrame(tick);
      };
      tickHandle = requestAnimationFrame(tick);
    }
  }

  function stop() {
    if (!recorder) return Promise.resolve(null);
    return new Promise((resolve) => {
      const onEnd = () => {
        recorder.removeEventListener("stop", onEnd);
        const ext = extensionFor(mime);
        // Reconstruct the blob from the cached chunks (more reliable
        // than relying on the URL surviving teardown).
        const type = recorder._blobType || mime || "video/webm";
        const blob = new Blob(chunks, { type });
        const result = /** @type {RecorderResult} */ ({
          url: recorder._blobUrl || URL.createObjectURL(blob),
          size: blob.size,
          mime: type,
          ext,
          audio: hasAudioTrack,
          hash: generateHash(),
          filename: "", // filled in by caller
          blob,
        });
        // tear down canvas-capture tracks
        if (stream) stream.getTracks().forEach((t) => t.stop());
        // release the recorder-owned audio stream
        releaseRecorderAudio();
        recorder = null;
        stream = null;
        usingFallback = false;
        hasAudioTrack = false;
        if (fallbackCanvas && fallbackCanvas.parentNode) {
          fallbackCanvas.parentNode.removeChild(fallbackCanvas);
        }
        fallbackCanvas = null;
        fallbackCtx = null;
        resolve(result);
      };
      recorder.addEventListener("stop", onEnd);
      try { recorder.stop(); } catch (_) { onEnd(); }
    });
  }

  return {
    ok: true,
    start,
    stop,
    get isRecording() { return !!recorder && recorder.state === "recording"; },
    get mime() { return mime; },
    get ext() { return extensionFor(mime); },
    get fallbackCanvas() { return fallbackCanvas; },
    get isFallback() { return usingFallback; },
    get hasAudio() { return hasAudioTrack; },
    get canHaveAudio() { return allowAudio; },
    copyFrame,
  };
}

/**
 * Generate a short, unique hash for a recording. Combines the current
 * timestamp with a random suffix so consecutive recordings never share
 * a filename even within the same millisecond.
 */
export function generateHash() {
  const t = Date.now().toString(36);            // base36 timestamp
  const r = Math.floor(Math.random() * 0xffffff).toString(36).padStart(4, "0");
  return `${t}-${r}`;
}

/**
 * Build a friendly filename with a date prefix + the recording hash.
 * Format: liquid-glass-YYYYMMDD-HHMMSS-<hash>.<ext>
 */
export function buildFilename(hash, ext) {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  return `liquid-glass-${stamp}-${hash}.${ext}`;
}
