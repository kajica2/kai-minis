import { createWavCapture } from "./wav-capture.js";

function clockText(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function createRecording({ root, acquireAudio, releaseAudio }) {
  root.classList.add("recording-meter");
  root.innerHTML = `
    <div class="recording-header">
      <h3 class="recording-title">Record a take</h3>
      <p class="recording-description">See the waveform as you play. Download the uncompressed WAV before leaving this page.</p>
    </div>
    <div class="recording-controls">
      <button class="practice-button recording-button" type="button">Start recording</button>
      <span class="recording-time" hidden></span>
    </div>
    <canvas class="recording-waveform" width="480" height="84" role="img" aria-label="Microphone waveform"></canvas>
    <p class="recording-status" role="status" aria-atomic="true"></p>
    <div class="recording-player" hidden>
      <audio controls preload="metadata" aria-label="Play recording"></audio>
      <a class="recording-download" download>Download WAV</a>
    </div>
  `;

  const canvas = root.querySelector(".recording-waveform");
  const button = root.querySelector(".recording-button");
  const time = root.querySelector(".recording-time");
  const status = root.querySelector(".recording-status");
  const player = root.querySelector(".recording-player");
  const audio = player.querySelector("audio");
  const download = player.querySelector(".recording-download");
  const context = canvas.getContext("2d");
  const viewEvents = new AbortController();

  let state = "idle";
  let destroyed = false;
  let ownsAudio = false;
  let active = null;
  let take = null;
  let frame = 0;
  const supported = typeof window.AudioWorkletNode === "function";

  function paint() {
    if (destroyed || !context) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const scale = Math.min(3, window.devicePixelRatio || 1);
    const width = Math.max(1, Math.round(rect.width * scale));
    const height = Math.max(1, Math.round(rect.height * scale));
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;

    const style = getComputedStyle(canvas);
    const wave = style.getPropertyValue("--recording-wave").trim() || style.getPropertyValue("--accent").trim() || "#9cb33d";
    const baseline = style.getPropertyValue("--recording-baseline").trim() || style.getPropertyValue("--line").trim() || "#55594d";
    const played = style.getPropertyValue("--recording-progress").trim() || style.getPropertyValue("--ink").trim() || "#d7e6a3";
    const middle = height / 2;
    const amplitude = height * .41;

    context.clearRect(0, 0, width, height);
    context.strokeStyle = baseline;
    context.lineWidth = scale;
    context.beginPath();
    context.moveTo(0, middle);
    context.lineTo(width, middle);
    context.stroke();

    if (active && (state === "recording" || state === "finishing")) {
      context.strokeStyle = wave;
      context.lineWidth = scale * 1.4;
      context.beginPath();
      const length = active.samples.length;
      const step = Math.max(1, Math.floor(length / rect.width));
      for (let index = 0; index < length; index += step) {
        const x = index / Math.max(1, length - 1) * width;
        const y = middle - active.samples[index] * amplitude;
        if (index === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.stroke();
      return;
    }

    if (!take?.peaks.length) return;
    const bars = Math.max(1, Math.min(take.peaks.length, Math.floor(rect.width / 4)));
    const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : take.duration;
    const progress = duration > 0 ? audio.currentTime / duration : 0;
    context.lineWidth = 2 * scale;
    for (let bar = 0; bar < bars; bar += 1) {
      const start = Math.floor(bar * take.peaks.length / bars);
      const end = Math.floor((bar + 1) * take.peaks.length / bars);
      let peak = 0;
      for (let index = start; index < end; index += 1) peak = Math.max(peak, take.peaks[index] || 0);
      const x = (bar + .5) * width / bars;
      const extent = Math.max(scale, peak * amplitude);
      context.strokeStyle = (bar + .5) / bars <= progress ? played : wave;
      context.beginPath();
      context.moveTo(x, middle - extent);
      context.lineTo(x, middle + extent);
      context.stroke();
    }
  }

  function present(next, message) {
    state = next;
    root.dataset.state = next;
    const busy = next === "requesting" || next === "recording" || next === "finishing";
    button.disabled = !supported || next === "requesting" || next === "finishing";
    button.textContent = {
      requesting: "Waiting for mic…",
      recording: "Stop recording",
      finishing: "Finishing…",
    }[next] || "Start recording";
    player.hidden = busy || !take;
    time.hidden = next !== "recording" && next !== "finishing";
    status.textContent = message;
    canvas.setAttribute("aria-label", next === "recording" || next === "finishing"
      ? "Live microphone waveform"
      : take ? "Recorded audio waveform" : "Microphone waveform");
    paint();
  }

  function releaseCapture() {
    if (!ownsAudio) return;
    ownsAudio = false;
    releaseAudio();
  }

  function stopDrawing() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function clearTake() {
    if (!take) return;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    URL.revokeObjectURL(take.url);
    download.removeAttribute("href");
    take = null;
  }

  function discardSession() {
    if (!active) return;
    const session = active;
    active = null;
    session.events.abort();
    session.capture.destroy();
  }

  function fail(message) {
    stopDrawing();
    discardSession();
    releaseCapture();
    if (!destroyed) present("error", message);
  }

  function finish(session, { blob, duration, peaks }, reason) {
    if (destroyed || active !== session) return;
    stopDrawing();
    discardSession();
    releaseCapture();

    if (duration <= 0) {
      present("error", "No audio was captured. Start another take and let it run for a moment.");
      return;
    }

    let url;
    try {
      url = URL.createObjectURL(blob);
    } catch {
      present("error", "This browser could not prepare the WAV for playback or download.");
      return;
    }

    clearTake();
    take = { url, duration, peaks };
    audio.src = url;
    download.href = url;
    download.download = "maku-studio-take.wav";
    present("ready", reason || "WAV ready to play or download.");
  }

  async function start() {
    if (take) audio.pause();
    ownsAudio = true;
    present("requesting", "Allow microphone access to start recording.");
    let session;
    try {
      const { stream, analyser, context: audioContext, source } = await acquireAudio();
      if (destroyed) return;
      status.textContent = "Preparing WAV recording…";
      const capture = await createWavCapture({
        context: audioContext,
        source,
        onLimit() {
          if (active === session) void stop("The WAV reached its size limit and is ready to download.");
        },
        onError() {
          if (active === session) fail("Recording stopped because the audio capture failed.");
        },
      });
      if (destroyed || stream.active === false) {
        capture.destroy();
        if (!destroyed) fail("The microphone disconnected. Connect it and try again.");
        return;
      }

      session = {
        capture,
        samples: new Float32Array(analyser.fftSize),
        events: new AbortController(),
        startedAt: performance.now(),
      };
      active = session;
      for (const track of stream.getAudioTracks()) {
        track.addEventListener("ended", () => {
          if (active === session) void stop("The microphone disconnected. Your WAV is ready to download.");
        }, { once: true, signal: session.events.signal });
      }
      capture.start();
      if (active !== session) return;
      time.textContent = "0:00";
      present("recording", "Recording WAV from your microphone.");

      function drawFrame(now) {
        if (destroyed || active !== session || state !== "recording") return;
        try {
          analyser.getFloatTimeDomainData(session.samples);
        } catch {
          fail("The microphone waveform became unavailable. Start another take to try again.");
          return;
        }
        const elapsed = clockText(Math.floor(Math.max(0, now - session.startedAt) / 1000));
        if (time.textContent !== elapsed) time.textContent = elapsed;
        paint();
        frame = requestAnimationFrame(drawFrame);
      }
      frame = requestAnimationFrame(drawFrame);
    } catch (error) {
      if (destroyed) return;
      const denied = error?.name === "NotAllowedError" || error?.name === "PermissionDeniedError";
      fail(denied
        ? "Microphone access was denied. Allow access in your browser to record."
        : "Could not start WAV recording. Check the microphone and try again.");
    }
  }

  async function stop(reason) {
    const session = active;
    if (!session || state !== "recording") return;
    stopDrawing();
    present("finishing", "Finishing your WAV.");
    try {
      const recorded = await session.capture.stop();
      finish(session, recorded, reason);
    } catch {
      if (active === session) fail("Could not finish this WAV. Start another take to try again.");
    }
  }

  button.addEventListener("click", () => {
    if (state === "recording") void stop();
    else if (["idle", "ready", "error"].includes(state) && supported) void start();
  }, { signal: viewEvents.signal });

  for (const event of ["timeupdate", "durationchange", "seeked", "ended"]) {
    audio.addEventListener(event, paint, { signal: viewEvents.signal });
  }
  window.addEventListener("resize", paint, { signal: viewEvents.signal });
  const resizeObserver = typeof ResizeObserver === "function" ? new ResizeObserver(paint) : null;
  resizeObserver?.observe(canvas);
  const themeObserver = typeof MutationObserver === "function" ? new MutationObserver(paint) : null;
  themeObserver?.observe(document.documentElement, { attributes: true, attributeFilter: ["data-skin", "style"] });

  if (supported) present("idle", "");
  else present("error", "WAV recording is unavailable in this browser.");

  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stopDrawing();
      viewEvents.abort();
      resizeObserver?.disconnect();
      themeObserver?.disconnect();
      discardSession();
      releaseCapture();
      clearTake();
      button.disabled = true;
    },
  };
}
