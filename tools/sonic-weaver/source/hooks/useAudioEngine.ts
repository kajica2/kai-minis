import { useRef, useCallback, useState } from 'react';
import { HealingSessionPreset, NoiseType, HealingGoal, BinauralSettings, IsochronicSettings, NoiseSettings } from '../types';

// --- Type Definitions for Audio Nodes ---
interface BinauralNodes {
  oscL: OscillatorNode;
  oscR: OscillatorNode;
  pannerL: StereoPannerNode;
  pannerR: StereoPannerNode;
  gain: GainNode;
  analyser: AnalyserNode;
}

interface IsochronicNodes {
  osc: OscillatorNode;
  gain: GainNode;
  lfo: OscillatorNode;
  lfoGain: GainNode;
  analyser: AnalyserNode;
}

interface NoiseNodes {
  source: AudioBufferSourceNode;
  gain: GainNode;
  filter?: BiquadFilterNode;
  analyser: AnalyserNode;
}

// Smooth collection automation without changing ordinary manual controls.
function setParameter(param: AudioParam, value: number, context: AudioContext, smoothing: number) {
  if (smoothing > 0) {
    param.cancelScheduledValues(context.currentTime);
    param.setTargetAtTime(value, context.currentTime, smoothing);
  } else param.setValueAtTime(value, context.currentTime);
}

export const useAudioEngine = () => {
  const audioContextRef = useRef<AudioContext | null>(null);
  const outputRef = useRef<DynamicsCompressorNode | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const binauralNodesRef = useRef<Map<string, BinauralNodes>>(new Map());
  const isochronicNodesRef = useRef<Map<string, IsochronicNodes>>(new Map());
  const noiseNodesRef = useRef<Map<string, NoiseNodes>>(new Map());
  const sessionIntervalRef = useRef<number | null>(null);

  const [binauralAnalysers, setBinauralAnalysers] = useState<Map<string, AnalyserNode>>(new Map());
  const [isochronicAnalysers, setIsochronicAnalysers] = useState<Map<string, AnalyserNode>>(new Map());
  const [noiseAnalysers, setNoiseAnalysers] = useState<Map<string, AnalyserNode>>(new Map());


  const getAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      const ctx = audioContextRef.current;
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -18; limiter.knee.value = 6; limiter.ratio.value = 20;
      const output = ctx.createGain(); output.gain.value = 0.5;
      limiter.connect(output).connect(ctx.destination); outputRef.current = limiter;
      masterGainRef.current = output;
    }
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
    return audioContextRef.current;
  }, []);

  // Tap the exact post-limiter, post-master-gain mix; never request a mic.
  const captureMix = useCallback(async () => {
    const context = getAudioContext();
    if (context.state !== 'running') await context.resume();
    if (context.state !== 'running' || !masterGainRef.current) {
      throw new Error('Audio playback is unavailable. Start a sound layer and try again.');
    }
    const master = masterGainRef.current;
    const destination = context.createMediaStreamDestination();
    master.connect(destination);
    let released = false;
    return {
      stream: destination.stream,
      release: () => {
        if (released) return;
        released = true;
        try { master.disconnect(destination); } finally {
          destination.stream.getTracks().forEach(track => track.stop());
        }
      },
    };
  }, [getAudioContext]);

  // --- Binaural Beats Controller ---
  const removeBinaural = useCallback((id: string) => {
    const node = binauralNodesRef.current.get(id);
    if (node) {
      const { oscL, oscR, gain, analyser } = node;
      const context = getAudioContext();
      gain.gain.cancelScheduledValues(context.currentTime);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), context.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.5)

      setTimeout(() => {
          oscL.stop();
          oscR.stop();
          oscL.disconnect();
          oscR.disconnect();
          gain.disconnect();
          analyser.disconnect();
      }, 500)

      binauralNodesRef.current.delete(id);
      setBinauralAnalysers(prev => {
        const newMap = new Map(prev);
        newMap.delete(id);
        return newMap;
      });
    }
  }, [getAudioContext]);
  
  const syncBinaural = useCallback((settings: BinauralSettings, smoothing = 0) => {
    const context = getAudioContext();
    const existingNodes = binauralNodesRef.current.get(settings.id);

    if (existingNodes) { // Update existing nodes
        const { oscL, oscR, gain } = existingNodes;
        oscL.type = settings.waveform;
        oscR.type = settings.waveform;
        setParameter(oscL.frequency, settings.baseFreq - settings.beatFreq / 2, context, smoothing);
        setParameter(oscR.frequency, settings.baseFreq + settings.beatFreq / 2, context, smoothing);
        setParameter(gain.gain, settings.vol, context, smoothing);
    } else { // Create new nodes
        const oscL = context.createOscillator();
        const oscR = context.createOscillator();
        const pannerL = context.createStereoPanner();
        const pannerR = context.createStereoPanner();
        const gain = context.createGain();
        const analyser = context.createAnalyser();

        oscL.type = settings.waveform;
        oscR.type = settings.waveform;
        oscL.frequency.setValueAtTime(settings.baseFreq - settings.beatFreq / 2, context.currentTime);
        oscR.frequency.setValueAtTime(settings.baseFreq + settings.beatFreq / 2, context.currentTime);
        pannerL.pan.setValueAtTime(-1, context.currentTime);
        pannerR.pan.setValueAtTime(1, context.currentTime);
        gain.gain.setValueAtTime(0, context.currentTime);
        gain.gain.linearRampToValueAtTime(settings.vol, context.currentTime + 0.5);


        oscL.connect(pannerL).connect(gain);
        oscR.connect(pannerR).connect(gain);
        gain.connect(analyser).connect(outputRef.current!);

        oscL.start();
        oscR.start();

        binauralNodesRef.current.set(settings.id, { oscL, oscR, pannerL, pannerR, gain, analyser });
        setBinauralAnalysers(prev => new Map(prev).set(settings.id, analyser));
    }
  }, [getAudioContext]);


  // --- Isochronic Tones Controller ---
  const removeIsochronic = useCallback((id: string) => {
    const node = isochronicNodesRef.current.get(id);
    if (node) {
      const { osc, lfo, gain, analyser } = node;
      const context = getAudioContext();
      gain.gain.cancelScheduledValues(context.currentTime);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), context.currentTime);
       gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.5);

      setTimeout(() => {
        osc.stop();
        lfo.stop();
        osc.disconnect();
        lfo.disconnect();
        gain.disconnect();
        analyser.disconnect();
      }, 500)

      isochronicNodesRef.current.delete(id);
      setIsochronicAnalysers(prev => {
        const newMap = new Map(prev);
        newMap.delete(id);
        return newMap;
      });
    }
  }, [getAudioContext]);
  
  const syncIsochronic = useCallback((settings: IsochronicSettings, smoothing = 0) => {
    const context = getAudioContext();
    const existingNodes = isochronicNodesRef.current.get(settings.id);

    if (existingNodes) {
        const { osc, lfo, lfoGain } = existingNodes;
        osc.type = settings.waveform;
        setParameter(osc.frequency, settings.toneFreq, context, smoothing);
        setParameter(lfo.frequency, settings.pulseFreq, context, smoothing);
        setParameter(lfoGain.gain, settings.vol, context, smoothing);
    } else {
        const osc = context.createOscillator();
        const gain = context.createGain();
        const lfo = context.createOscillator();
        const lfoGain = context.createGain();
        const analyser = context.createAnalyser();
        
        osc.type = settings.waveform;
        osc.frequency.setValueAtTime(settings.toneFreq, context.currentTime);
        
        lfo.type = 'square';
        lfo.frequency.setValueAtTime(settings.pulseFreq, context.currentTime);
        
        gain.gain.setValueAtTime(0, context.currentTime);
        lfoGain.gain.setValueAtTime(settings.vol, context.currentTime);
        
        lfo.connect(lfoGain).connect(gain.gain);
        osc.connect(gain).connect(analyser).connect(outputRef.current!);
        
        lfo.start();
        osc.start();

        isochronicNodesRef.current.set(settings.id, { osc, gain, lfo, lfoGain, analyser });
        setIsochronicAnalysers(prev => new Map(prev).set(settings.id, analyser));
    }
  }, [getAudioContext]);


  // --- Noise Controller ---
  const removeNoise = useCallback((id: string) => {
    const node = noiseNodesRef.current.get(id);
    if (node) {
      const { source, gain, analyser } = node;
      const context = getAudioContext();
      gain.gain.cancelScheduledValues(context.currentTime);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), context.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.5)
      
      setTimeout(() => {
        source.stop();
        source.disconnect();
        gain.disconnect();
        analyser.disconnect();
      }, 500);
      
      noiseNodesRef.current.delete(id);
      setNoiseAnalysers(prev => {
        const newMap = new Map(prev);
        newMap.delete(id);
        return newMap;
      });
    }
  }, [getAudioContext]);
  
  const syncNoise = useCallback((settings: NoiseSettings, smoothing = 0) => {
    const context = getAudioContext();
    const existingNodes = noiseNodesRef.current.get(settings.id);

    if (existingNodes) {
        const { gain, filter } = existingNodes;
        if (smoothing > 0) setParameter(gain.gain, settings.vol, context, smoothing);
        else gain.gain.linearRampToValueAtTime(settings.vol, context.currentTime + 0.1);
        if (filter) {
            if (smoothing > 0) setParameter(filter.frequency, settings.filterFreq, context, smoothing);
            else filter.frequency.linearRampToValueAtTime(settings.filterFreq, context.currentTime + 0.1);
            setParameter(filter.Q, settings.filterQ, context, smoothing);
        }
        // Note: Noise type cannot be changed on an active node.
    } else {
        const bufferSize = 2 * context.sampleRate;
        const noiseBuffer = context.createBuffer(1, bufferSize, context.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = Math.random() * 2 - 1;
        }

        const source = context.createBufferSource();
        source.buffer = noiseBuffer;
        source.loop = true;
        const gain = context.createGain();
        const analyser = context.createAnalyser();
        gain.gain.setValueAtTime(0, context.currentTime);
        gain.gain.linearRampToValueAtTime(settings.vol, context.currentTime + 0.5);

        let lastNode: AudioNode = source;
        const nodes: NoiseNodes = {source, gain, analyser};
        
        if (settings.type === NoiseType.Pink || settings.type === NoiseType.Brown) {
            const filter = context.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.value = settings.filterFreq;
            filter.Q.value = settings.filterQ;
            lastNode = lastNode.connect(filter);
            nodes.filter = filter;
        }

        lastNode.connect(gain).connect(analyser).connect(outputRef.current!);
        source.start();
        noiseNodesRef.current.set(settings.id, nodes);
        setNoiseAnalysers(prev => new Map(prev).set(settings.id, analyser));
    }
  }, [getAudioContext]);


  // --- Listening Session Controller ---
  const stopAll = useCallback(() => {
    binauralNodesRef.current.forEach((_, id) => removeBinaural(id));
    isochronicNodesRef.current.forEach((_, id) => removeIsochronic(id));
    noiseNodesRef.current.forEach((_, id) => removeNoise(id));
  }, [removeBinaural, removeIsochronic, removeNoise]);

  const stopHealingSession = useCallback(() => {
    if (sessionIntervalRef.current) {
        clearInterval(sessionIntervalRef.current);
        sessionIntervalRef.current = null;
    }
    stopAll();
  }, [stopAll]);
  
  const playHealingSession = useCallback((session: HealingSessionPreset, onProgress: (progress: number, remaining: string) => void) => {
    stopHealingSession();
    
    const { baseSettings, duration, goal } = session;
    const { binaural, isochronic, noise } = baseSettings;

    // Create a mutable copy of the settings for automation
    const currentSettings = JSON.parse(JSON.stringify(baseSettings));

    currentSettings.binaural.forEach((s: BinauralSettings) => s.isPlaying && syncBinaural(s));
    currentSettings.isochronic.forEach((s: IsochronicSettings) => s.isPlaying && syncIsochronic(s));
    currentSettings.noise.forEach((s: NoiseSettings) => s.isPlaying && syncNoise(s));

    const totalDurationSec = duration * 60;
    const startTime = Date.now();

    sessionIntervalRef.current = window.setInterval(() => {
        const elapsedTimeSec = (Date.now() - startTime) / 1000;
        const progress = Math.min(elapsedTimeSec / totalDurationSec, 1);
        
        const remainingSec = totalDurationSec - elapsedTimeSec;
        const remainingMinutes = Math.floor(remainingSec / 60);
        const remainingSeconds = Math.floor(remainingSec % 60);
        const remainingString = `${remainingMinutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
        onProgress(progress, remainingString);

        if (progress >= 1) {
            stopHealingSession();
            return;
        }

        // --- Automation Logic ---
        // 1. Define target frequencies based on brainwave entrainment goals
        let targetEntrainmentFreq: number | null = null;
        switch (goal) {
            case HealingGoal.Focus: targetEntrainmentFreq = 15.0; break; // Mid Beta for focus
            case HealingGoal.Relax: targetEntrainmentFreq = 6.0; break;  // Mid Theta for relaxation
            case HealingGoal.Sleep: targetEntrainmentFreq = 2.5; break;  // Mid Delta for sleep
        }
        
        // 2. Define a generic volume curve (10% fade-in, 10% fade-out)
        const FADE_DURATION_PERCENT = 0.1;
        let volumeMultiplier = 1.0;
        if (progress < FADE_DURATION_PERCENT) {
            volumeMultiplier = progress / FADE_DURATION_PERCENT; // Fade in
        } else if (progress > 1 - FADE_DURATION_PERCENT) {
            volumeMultiplier = (1 - progress) / FADE_DURATION_PERCENT; // Fade out
        }
        volumeMultiplier = Math.max(0, Math.min(1, volumeMultiplier)); // Clamp between 0 and 1

        // 3. Apply automation to each active layer
        currentSettings.binaural.forEach((s: BinauralSettings, i: number) => {
            if (!s.isPlaying) return;
            const originalSetting = binaural[i];
            
            if (targetEntrainmentFreq !== null) {
                // Interpolate beat frequency towards the goal
                s.beatFreq = originalSetting.beatFreq + (targetEntrainmentFreq - originalSetting.beatFreq) * progress;
            }
            s.vol = originalSetting.vol * volumeMultiplier;
            syncBinaural(s);
        });

        currentSettings.isochronic.forEach((s: IsochronicSettings, i: number) => {
            if (!s.isPlaying) return;
            const originalSetting = isochronic[i];

            if (targetEntrainmentFreq !== null) {
                // Interpolate pulse frequency towards the goal
                s.pulseFreq = originalSetting.pulseFreq + (targetEntrainmentFreq - originalSetting.pulseFreq) * progress;
            }
            s.vol = originalSetting.vol * volumeMultiplier;
            syncIsochronic(s);
        });

        currentSettings.noise.forEach((s: NoiseSettings, i: number) => {
            if (!s.isPlaying) return;
            const originalSetting = noise[i];
            s.vol = originalSetting.vol * volumeMultiplier;

            // For sleep, also lower the filter frequency to make noise deeper
            if (goal === HealingGoal.Sleep && s.type !== NoiseType.White) {
                 const targetFilterFreq = 400; // A deep, rumbly target
                 s.filterFreq = originalSetting.filterFreq + (targetFilterFreq - originalSetting.filterFreq) * progress;
            }
            syncNoise(s);
        });

    }, 100);

  }, [syncBinaural, syncIsochronic, syncNoise, stopHealingSession]);

  const getBinauralIds = useCallback(() => Array.from(binauralNodesRef.current.keys()), []);
  const getIsochronicIds = useCallback(() => Array.from(isochronicNodesRef.current.keys()), []);
  const getNoiseIds = useCallback(() => Array.from(noiseNodesRef.current.keys()), []);


  return {
    captureMix,
    syncBinaural,
    removeBinaural,
    getBinauralIds,
    syncIsochronic,
    removeIsochronic,
    getIsochronicIds,
    syncNoise,
    removeNoise,
    getNoiseIds,
    playHealingSession,
    stopHealingSession,
    binauralAnalysers,
    isochronicAnalysers,
    noiseAnalysers,
  };
};