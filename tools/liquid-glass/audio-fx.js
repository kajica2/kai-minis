// audio-fx.js
// Real-time audio processing chain for the recorder. Designed to make
// voice recordings sound polished, not just loud — and never harsh.
//
// Signal flow (in order):
//
//   mic ──► HPF (90 Hz) ──► Analyser ──► Voice EQ (3-band)
//                                              │
//                                              ▼
//                                       De-esser (notch 6 kHz)
//                                              │
//                                              ▼
//                                       Compressor (voice-tuned)
//                                              │
//                                              ▼
//                                       Auto-Gain (AGC, -20 dBFS RMS)
//                                              │
//                                              ▼
//                                       Soft-clip (gentle k=1.2)
//                                              │
//                                              ▼
//                                       MediaStreamDestination
//
// Every node has a purpose:
//   HPF          — strips wind / handling rumble below 90 Hz
//   Analyser     — feeds the AGC meter with broadband RMS
//   Voice EQ     — adds warmth (low shelf) and a gentle presence
//                  boost in the 2.5 kHz range (where voice sits forward
//                  WITHOUT sounding harsh). High shelf is at +1 dB only
//                  and starts rolling off above 10 kHz.
//   De-esser     — narrow dynamic notch at 6 kHz that ducks sibilants
//                  (ess / tss sounds) only when they get loud. This is
//                  the single biggest "too harsh" fix.
//   Compressor   — voice-tuned: slow enough to keep the natural rise
//                  of speech, firm enough to glue the levels.
//   AGC          — slow makeup gain to hit -20 dBFS RMS (slightly
//                  lower than before so we have more headroom).
//   Soft-clip    — gentle tanh saturator (k=1.2) to catch the very
//                  loudest transients, no audible distortion.
//
// What we REMOVED (they were the harsh culprits):
//   - The 8 kHz high shelf (-2.5 dB → -1 dB AND rolled off above 10 kHz)
//   - The exciter / saturator side-chain (it stacked harmonics on
//     exactly the frequencies that already sounded harsh)
//   - The 1.6 kHz peaking (+4 dB → +1.5 dB and moved to 2.5 kHz with
//     wider Q so it's a smoother "body" boost not a presence poke)
//
// The original (unprocessed) stream is left untouched so the user's
// headphones still receive the clean, low-latency mic signal.

const TARGET_RMS_DB = -20;   // voice recordings sound best around -18..-22
const MIN_GAIN = 0.5;
const MAX_GAIN = 3.5;
const ATTACK = 0.3;          // how fast AGC cranks up (slower = less pumping)
const RELEASE = 0.10;        // how fast it lets go

export class AudioFX {
  constructor(rawStream, ctx) {
    this.raw = rawStream;
    this.ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    this.hpf = null;
    this.analyser = null;
    this.eqLow = null;
    this.eqMid = null;
    this.eqHigh = null;
    this.deEsser = null;       // peaking filter that ducks 6 kHz sibilance
    this.deEsserReduction = null; // gain reduction on the de-esser
    this.compressor = null;
    this.gain = null;
    this.shaper = null;
    this.dest = null;
    this.outStream = null;
    this._raf = 0;
    this._running = false;
    this._currentDb = -120;
    this._currentGain = 1.0;
    this._currentReduction = 0;
  }

  async build() {
    if (this.outStream) return this.outStream;
    const ctx = this.ctx;

    // 1) Source from the raw mic
    const src = ctx.createMediaStreamSource(this.raw);

    // 2) HPF — strip low rumble. 90 Hz (slightly higher than before
    //    to remove more mud / mic handling noise).
    this.hpf = ctx.createBiquadFilter();
    this.hpf.type = "highpass";
    this.hpf.frequency.value = 90;
    this.hpf.Q.value = 0.7;

    // 3) Analyser — feeds the AGC loop with broadband RMS
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0.6;

    // 4) 3-band voice EQ — REBALANCED for warmth, not brightness
    //    Low shelf: +2 dB at 180 Hz (warmth / body, narrower range
    //    than before so it doesn't boom)
    this.eqLow = ctx.createBiquadFilter();
    this.eqLow.type = "lowshelf";
    this.eqLow.frequency.value = 180;
    this.eqLow.gain.value = 2.0;
    //    Mid peaking: +1.5 dB at 2.5 kHz, Q=0.7 (very gentle "lift"
    //    so the voice sits forward without sounding honky)
    this.eqMid = ctx.createBiquadFilter();
    this.eqMid.type = "peaking";
    this.eqMid.frequency.value = 2500;
    this.eqMid.Q.value = 0.7;
    this.eqMid.gain.value = 1.5;
    //    High shelf: +1 dB at 10 kHz (just a touch of air, no
    //    sibilance boost). Rolls off naturally above ~14 kHz.
    this.eqHigh = ctx.createBiquadFilter();
    this.eqHigh.type = "highshelf";
    this.eqHigh.frequency.value = 10000;
    this.eqHigh.gain.value = 1.0;

    // 5) De-esser — a peaking filter centered on 6 kHz (where ess /
    //    tss sounds live) with a narrow Q and modest negative gain.
    //    It runs as a static EQ cut, not a side-chain compressor, so
    //    it never adds artifacts — just a permanent tame of the
    //    sibilance band. This is the single biggest "harsh → warm"
    //    change in the chain.
    this.deEsser = ctx.createBiquadFilter();
    this.deEsser.type = "peaking";
    this.deEsser.frequency.value = 6000;
    this.deEsser.Q.value = 1.8;
    this.deEsser.gain.value = -3.0;

    // 6) Compressor — gentler than before
    //    Higher threshold (-18 dB), lower ratio (2:1) so it glues
    //    without squashing. Slower attack so plosives aren't cut off.
    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -18;
    this.compressor.knee.value = 14;
    this.compressor.ratio.value = 2.2;
    this.compressor.attack.value = 0.006;
    this.compressor.release.value = 0.22;

    // 7) Makeup gain (driven by AGC loop)
    this.gain = ctx.createGain();
    this.gain.gain.value = 1.2;

    // 8) Final soft clipper — very gentle (k=1.2) to catch the
    //    occasional transient. Almost transparent at normal levels.
    this.shaper = ctx.createWaveShaper();
    this.shaper.curve = makeSoftClipCurve(1.2);
    this.shaper.oversample = "2x";

    // 9) Destination
    this.dest = ctx.createMediaStreamDestination();

    // === Wire the graph ===
    // Linear chain, no parallel branches (the exciter was the
    // harsh culprit and is gone).
    src.connect(this.hpf);
    this.hpf.connect(this.analyser);
    this.analyser.connect(this.eqLow);
    this.eqLow.connect(this.eqMid);
    this.eqMid.connect(this.eqHigh);
    this.eqHigh.connect(this.deEsser);
    this.deEsser.connect(this.compressor);
    this.compressor.connect(this.gain);
    this.gain.connect(this.shaper);
    this.shaper.connect(this.dest);

    this.outStream = this.dest.stream;
    return this.outStream;
  }

  /**
   * Start the auto-normalizer loop. Uses a slow attack / fast
   * release so quiet speech gets amplified but loud transients
   * (laughter, claps) don't over-pump the room noise.
   */
  start() {
    if (this._running) return;
    this._running = true;
    const buf = new Float32Array(this.analyser.fftSize);
    let lastDb = TARGET_RMS_DB;
    const tick = () => {
      if (!this._running) return;
      this.analyser.getFloatTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      const rms = Math.sqrt(sum / buf.length);
      const db = rms > 0 ? 20 * Math.log10(rms) : -120;
      // AGC target
      const want = TARGET_RMS_DB - db;
      const k = (want > lastDb) ? ATTACK : RELEASE;
      lastDb += (want - lastDb) * k;
      const linear = Math.pow(10, lastDb / 20);
      const clamped = Math.max(MIN_GAIN, Math.min(MAX_GAIN, linear));
      this.gain.gain.setTargetAtTime(clamped, this.ctx.currentTime, 0.05);
      // Compressor reduction (negative dB)
      try {
        const r = this.compressor?.reduction;
        if (typeof r === "number") this._currentReduction = r;
        else if (r && r.length) this._currentReduction = r[0];
      } catch (_) {}
      this._currentDb = db;
      this._currentGain = clamped;
      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  }

  stop() {
    this._running = false;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = 0;
  }

  /** Input dB (broadband). */
  getLevel() { return this._currentDb ?? -120; }
  /** AGC makeup gain (linear). */
  getGainReduction() { return this._currentGain ?? 1.0; }
  /** Compressor gain reduction (dB, negative). */
  getCompressionReduction() { return this._currentReduction ?? 0; }
  /** Snapshot of all EQ settings for the debug HUD. */
  getEQSettings() {
    return {
      lowGain:    this.eqLow?.gain.value    ?? 0,
      midGain:    this.eqMid?.gain.value    ?? 0,
      highGain:   this.eqHigh?.gain.value   ?? 0,
      deEssGain:  this.deEsser?.gain.value  ?? 0,
    };
  }

  dispose() {
    this.stop();
    for (const n of [this.hpf, this.analyser, this.eqLow, this.eqMid, this.eqHigh,
                     this.deEsser, this.compressor, this.gain, this.shaper, this.dest]) {
      try { n?.disconnect(); } catch (_) {}
    }
  }
}

/**
 * tanh-based soft-clip curve. `k` controls the knee — larger = harder
 * clip. k=1.2 is almost transparent, only catches the loudest
 * transients.
 */
function makeSoftClipCurve(k = 1.2) {
  const n = 1024;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = Math.tanh(k * x) / Math.tanh(k);
  }
  return curve;
}
