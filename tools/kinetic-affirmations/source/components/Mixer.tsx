import React, { useEffect, useRef, useState } from "react";
import { Range } from "./Studio";
import type { Stage } from "../studio";

export const silent = {
  music: false,
  musicLevel: 20,
  noise: "Off",
  noiseLevel: 20,
  tone: 0,
  toneLevel: 10,
  voice: "",
  voiceLevel: 30,
  interval: 8,
  rate: 90,
  file: "",
  fileLevel: 20,
};
type Mix = typeof silent;
let context: AudioContext | undefined;
export function unlock() {
  if (!window.AudioContext) return;
  context ??= new AudioContext();
  if (context.state === "suspended") context.resume().catch(() => {});
}
function texture(ctx: AudioContext, name: string) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate);
  const out = buffer.getChannelData(0);
  let brown = 0,
    pink = 0,
    slow = 0;
  for (let i = 0; i < out.length; i++) {
    const white = Math.random() * 2 - 1;
    brown = 0.985 * brown + 0.015 * white;
    pink = 0.8 * pink + 0.2 * white;
    slow = 0.999 * slow + 0.001 * white;
    out[i] =
      name === "Brown"
        ? brown * 3
        : name === "White"
          ? white * 0.5
          : name === "Pink"
            ? 0.15 * white + 0.45 * pink + brown + slow * 3
            : name === "Rain"
              ? pink * 0.55 + white * (Math.random() < 0.002 ? 1 : 0.08)
              : name === "Fire"
                ? brown + (Math.random() < 0.0008 ? white : 0)
                : name === "Forest"
                  ? slow * 5 + pink * 0.1
                  : brown * (2 + Math.sin((4 * Math.PI * i) / out.length));
  }
  return buffer;
}
export function useSound(m: Mix, stage: Stage, playing: boolean) {
  const latest = useRef(m);
  latest.current = m;
  const gains = useRef<GainNode[]>([]);
  useEffect(() => {
    const ctx = context;
    if (!playing || !ctx) return;
    const nodes: AudioScheduledSourceNode[] = [];
    const volumes = [m.noiseLevel * 0.001, m.toneLevel * 0.001];
    gains.current = volumes.map((volume) => {
      const g = ctx.createGain();
      g.gain.value = 0;
      g.gain.setTargetAtTime(volume, ctx.currentTime, 0.15);
      g.connect(ctx.destination);
      return g;
    });
    if (m.noise !== "Off") {
      const source = ctx.createBufferSource();
      source.buffer = texture(ctx, m.noise);
      source.loop = true;
      source.connect(gains.current[0]);
      nodes.push(source);
    }
    if (m.tone) {
      const merge = ctx.createChannelMerger(2);
      merge.connect(gains.current[1]);
      [90, 90 + m.tone].forEach((hz, i) => {
        const osc = ctx.createOscillator();
        osc.frequency.value = hz;
        osc.connect(merge, 0, i);
        nodes.push(osc);
      });
    }
    nodes.forEach((node) => node.start());
    const current = gains.current;
    return () => {
      current.forEach((g) => g.gain.setTargetAtTime(0, ctx.currentTime, 0.025));
      nodes.forEach((node) => node.stop(ctx.currentTime + 0.12));
      setTimeout(() => current.forEach((g) => g.disconnect()), 160);
    };
  }, [playing, m.noise, m.tone]);
  useEffect(() => {
    if (playing && context)
      gains.current.forEach((g, i) =>
        g.gain.setTargetAtTime(
          (i ? m.toneLevel : m.noiseLevel) * 0.001,
          context!.currentTime,
          0.06,
        ),
      );
  }, [m.toneLevel, m.noiseLevel]);
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!playing || !m.voice || !synth) return;
    const voice = synth
      .getVoices()
      .find((v) => v.localService && v.voiceURI === m.voice);
    if (!voice) return;
    let index = 0;
    const say = () => {
      if (synth.speaking || !latest.current.voiceLevel) return;
      const line =
        stage.affirmation || stage.words[index++ % stage.words.length];
      const item = new SpeechSynthesisUtterance(line);
      item.voice = voice;
      item.lang = voice.lang;
      item.volume = latest.current.voiceLevel / 100;
      item.rate = latest.current.rate / 100;
      synth.speak(item);
    };
    say();
    const timer = setInterval(say, m.interval * 1000);
    return () => {
      clearInterval(timer);
      synth.cancel();
    };
  }, [stage, playing, m.voice, m.interval]);
  useLoop(m.music ? "./aurora.mp3" : "", m.musicLevel, playing);
  useLoop(m.file, m.fileLevel, playing);
}

function useLoop(url: string, volume: number, playing: boolean) {
  const audio = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    if (!url) return;
    const a = new Audio(url);
    audio.current = a;
    a.loop = true;
    a.volume = 0;
    return () => {
      a.pause();
      a.removeAttribute("src");
      audio.current = null;
      if (url.startsWith("blob:")) URL.revokeObjectURL(url);
    };
  }, [url]);
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    if (playing)
      a.play().catch(() => {
        if (a.error) alert("This browser cannot play that file.");
      });
    const start = a.volume,
      end = playing ? volume / 100 : 0;
    let step = 0;
    const fade = setInterval(() => {
      step++;
      a.volume = Math.min(1, Math.max(0, start + ((end - start) * step) / 10));
      if (step === 10) {
        clearInterval(fade);
        if (!playing) a.pause();
      }
    }, 20);
    return () => clearInterval(fade);
  }, [url, volume, playing]);
}
export function Mixer({ mix, set }: { mix: Mix; set: (m: Mix) => void }) {
  const [voices, list] = useState<SpeechSynthesisVoice[]>([]),
    [recording, record] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null),
    alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    const synth = window.speechSynthesis,
      refresh = () =>
        list(synth?.getVoices().filter((v) => v.localService) || []);
    refresh();
    synth?.addEventListener("voiceschanged", refresh);
    return () => {
      alive.current = false;
      synth?.removeEventListener("voiceschanged", refresh);
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, []);
  async function capture() {
    if (recording) {
      recorder.current?.stop();
      return;
    }
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const rec = new MediaRecorder(stream);
      recorder.current = rec;
      rec.ondataavailable = (e) => {
        if (alive.current && e.data.size)
          set({ ...mix, file: URL.createObjectURL(e.data) });
      };
      rec.onstop = () => {
        rec.stream.getTracks().forEach((t) => t.stop());
        record(false);
      };
      rec.start();
      record(true);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      alert("Microphone unavailable. You can load an audio file instead.");
    }
  }
  return (
    <div className="stack">
      <small>
        Start low. Headphones separate the left and right tones. Changes play
        when you close settings and resume.
      </small>
      <label>
        <input
          type="checkbox"
          checked={mix.music}
          onChange={() => set({ ...mix, music: !mix.music })}
        />{" "}
        Aurora · original ambient loop
      </label>
      {mix.music && (
        <Range
          label="Music volume"
          value={mix.musicLevel}
          set={(musicLevel) => set({ ...mix, musicLevel })}
        />
      )}
      <label>
        Noise & ambience{" "}
        <select
          value={mix.noise}
          onChange={(e) => set({ ...mix, noise: e.target.value })}
        >
          {[
            "Off",
            "White",
            "Pink",
            "Brown",
            "Rain",
            "Ocean",
            "Forest",
            "Fire",
          ].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      <Range
        label="Noise volume"
        value={mix.noiseLevel}
        set={(noiseLevel) => set({ ...mix, noiseLevel })}
      />
      <label>
        Stereo difference{" "}
        <select
          value={mix.tone}
          onChange={(e) => set({ ...mix, tone: +e.target.value })}
        >
          {[0, 4, 6, 8, 10, 12].map((v) => (
            <option key={v} value={v}>
              {v ? v + " Hz" : "Off"}
            </option>
          ))}
        </select>
      </label>
      <Range
        label="Tone volume"
        value={mix.toneLevel}
        set={(toneLevel) => set({ ...mix, toneLevel })}
      />
      <label>
        Local voice{" "}
        <select
          value={mix.voice}
          onChange={(e) => set({ ...mix, voice: e.target.value })}
        >
          <option value="">
            {voices.length ? "Off" : "No local voices available"}
          </option>
          {voices.map((v) => (
            <option value={v.voiceURI} key={v.voiceURI}>
              {v.name}
            </option>
          ))}
        </select>
      </label>
      {mix.voice && (
        <>
          <Range
            label="Voice volume"
            value={mix.voiceLevel}
            set={(voiceLevel) => set({ ...mix, voiceLevel })}
          />
          <Range
            label="Voice speed (%)"
            min={50}
            max={150}
            value={mix.rate}
            set={(rate) => set({ ...mix, rate })}
          />
          <Range
            label="Interval (seconds)"
            min={3}
            max={60}
            value={mix.interval}
            set={(interval) => set({ ...mix, interval })}
          />
        </>
      )}
      <label>
        Loop personal audio{" "}
        <input
          type="file"
          accept="audio/*"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) set({ ...mix, file: URL.createObjectURL(file) });
          }}
        />
      </label>
      {navigator.mediaDevices && window.MediaRecorder && (
        <button onClick={capture}>
          {recording ? "Stop recording" : "Record my voice"}
        </button>
      )}
      {mix.file && (
        <>
          <Range
            label="File volume"
            value={mix.fileLevel}
            set={(fileLevel) => set({ ...mix, fileLevel })}
          />
          <button onClick={() => set({ ...mix, file: "" })}>
            Remove recording or file
          </button>
        </>
      )}
      <small>
        Audio stays in this tab. Closing settings during recording discards that
        take.
      </small>
    </div>
  );
}
