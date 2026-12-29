
import { useRef, useCallback, useMemo } from 'react';
import type { SessionSettings } from '../types';

export interface AudioManagerSettings extends SessionSettings {
  wordList: string[];
}

const BINAURAL_FREQUENCIES = {
  alpha: { base: 90, diff: 10 }, // 10 Hz
  theta: { base: 90, diff: 6 },  // 6 Hz
};

const createBrownNoiseBuffer = (context: AudioContext): AudioBuffer => {
    const bufferSize = 2 * context.sampleRate;
    const buffer = context.createBuffer(1, bufferSize, context.sampleRate);
    const output = buffer.getChannelData(0);
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = output[i];
        output[i] *= 3.5; 
    }
    return buffer;
}

export const useAudioManager = () => {
  const audioContextRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  
  const noiseNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const noiseGainRef = useRef<GainNode | null>(null);

  const binauralLeftOscRef = useRef<OscillatorNode | null>(null);
  const binauralRightOscRef = useRef<OscillatorNode | null>(null);
  const binauralGainRef = useRef<GainNode | null>(null);
  const binauralMergerRef = useRef<ChannelMergerNode | null>(null);

  const subliminalIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const currentSettingsRef = useRef<AudioManagerSettings | null>(null);
  
  const stopAudio = useCallback(() => {
    if (noiseNodeRef.current) {
        noiseNodeRef.current.stop();
        noiseNodeRef.current.disconnect();
        noiseNodeRef.current = null;
    }
    if(noiseGainRef.current) {
        noiseGainRef.current.disconnect();
        noiseGainRef.current = null;
    }

    if (binauralLeftOscRef.current) {
        binauralLeftOscRef.current.stop();
        binauralLeftOscRef.current.disconnect();
        binauralLeftOscRef.current = null;
    }
    if (binauralRightOscRef.current) {
        binauralRightOscRef.current.stop();
        binauralRightOscRef.current.disconnect();
        binauralRightOscRef.current = null;
    }
    if(binauralGainRef.current) {
        binauralGainRef.current.disconnect();
        binauralGainRef.current = null;
    }
    if(binauralMergerRef.current) {
        binauralMergerRef.current.disconnect();
        binauralMergerRef.current = null;
    }

    if (subliminalIntervalRef.current) {
        clearInterval(subliminalIntervalRef.current);
        subliminalIntervalRef.current = null;
    }
    window.speechSynthesis?.cancel();
  }, []);

  const updateSettings = useCallback((settings: AudioManagerSettings) => {
    currentSettingsRef.current = settings;
    const context = audioContextRef.current;
    if (!context || context.state !== 'running' || !masterGainRef.current) return;

    // --- Ambient Noise ---
    if (settings.ambient === 'brown-noise' && !noiseNodeRef.current) {
        noiseGainRef.current = context.createGain();
        noiseGainRef.current.gain.setValueAtTime(0.05, context.currentTime);
        noiseGainRef.current.connect(masterGainRef.current);
        
        noiseNodeRef.current = context.createBufferSource();
        noiseNodeRef.current.buffer = createBrownNoiseBuffer(context);
        noiseNodeRef.current.loop = true;
        noiseNodeRef.current.connect(noiseGainRef.current);
        noiseNodeRef.current.start();
    } else if (settings.ambient === 'none' && noiseNodeRef.current) {
        noiseNodeRef.current.stop();
        noiseNodeRef.current.disconnect();
        noiseNodeRef.current = null;
        if(noiseGainRef.current) {
            noiseGainRef.current.disconnect();
            noiseGainRef.current = null;
        }
    }
    
    // --- Binaural Beats ---
    const isPlayingBinaural = !!binauralLeftOscRef.current;
    if(settings.binaural !== 'none' && !isPlayingBinaural) {
        const freqs = BINAURAL_FREQUENCIES[settings.binaural];
        binauralGainRef.current = context.createGain();
        binauralGainRef.current.gain.setValueAtTime(0.03, context.currentTime);
        binauralGainRef.current.connect(masterGainRef.current);

        binauralMergerRef.current = context.createChannelMerger(2);
        binauralMergerRef.current.connect(binauralGainRef.current);

        binauralLeftOscRef.current = context.createOscillator();
        binauralLeftOscRef.current.type = 'sine';
        binauralLeftOscRef.current.frequency.setValueAtTime(freqs.base, context.currentTime);
        binauralLeftOscRef.current.connect(binauralMergerRef.current, 0, 0);
        binauralLeftOscRef.current.start();

        binauralRightOscRef.current = context.createOscillator();
        binauralRightOscRef.current.type = 'sine';
        binauralRightOscRef.current.frequency.setValueAtTime(freqs.base + freqs.diff, context.currentTime);
        binauralRightOscRef.current.connect(binauralMergerRef.current, 0, 1);
        binauralRightOscRef.current.start();
    } else if (settings.binaural === 'none' && isPlayingBinaural) {
        if (binauralLeftOscRef.current) {
            binauralLeftOscRef.current.stop();
            binauralLeftOscRef.current.disconnect();
            binauralLeftOscRef.current = null;
        }
        if (binauralRightOscRef.current) {
            binauralRightOscRef.current.stop();
            binauralRightOscRef.current.disconnect();
            binauralRightOscRef.current = null;
        }
        if (binauralGainRef.current) {
            binauralGainRef.current.disconnect();
            binauralGainRef.current = null;
        }
        if(binauralMergerRef.current) {
            binauralMergerRef.current.disconnect();
            binauralMergerRef.current = null;
        }
    } else if (settings.binaural !== 'none' && isPlayingBinaural) {
        const freqs = BINAURAL_FREQUENCIES[settings.binaural];
        binauralLeftOscRef.current?.frequency.setValueAtTime(freqs.base, context.currentTime);
        binauralRightOscRef.current?.frequency.setValueAtTime(freqs.base + freqs.diff, context.currentTime);
    }
    
    // --- Subliminal Speech ---
    if (settings.subliminal && window.speechSynthesis && !subliminalIntervalRef.current) {
      subliminalIntervalRef.current = setInterval(() => {
        const currentWords = currentSettingsRef.current?.wordList ?? [];
        if (window.speechSynthesis.speaking || currentWords.length === 0) {
          return;
        }
        const voice = window.speechSynthesis.getVoices().find(v=>v.localService);
        if (!voice) return;
        const word = currentWords[Math.floor(Math.random() * currentWords.length)];
        const utterance = new SpeechSynthesisUtterance(word);
        utterance.voice = voice;
        utterance.volume = 0.2; // Quiet, audible spoken prompt
        utterance.rate = 0.8;   // Slower
        utterance.pitch = 0.5;  // Deeper
        window.speechSynthesis.speak(utterance);
      }, 8000);
    } else if (!settings.subliminal && subliminalIntervalRef.current) {
      clearInterval(subliminalIntervalRef.current);
      subliminalIntervalRef.current = null;
      window.speechSynthesis?.cancel();
    }
  }, []);

  const start = useCallback((settings: AudioManagerSettings) => {
    currentSettingsRef.current = settings;
    if (!audioContextRef.current) return;
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume().then(()=>{ if (currentSettingsRef.current) updateSettings(currentSettingsRef.current); }).catch(()=>{});
    } else updateSettings(settings);
  }, [updateSettings]);

  const initialize = useCallback(() => {
    if (!audioContextRef.current) {
      try {
        const context = new (window.AudioContext || (window as any).webkitAudioContext)();
        audioContextRef.current = context;
        masterGainRef.current = context.createGain();
        masterGainRef.current.connect(context.destination);
      } catch (e) {
        console.error("Web Audio API is not supported in this browser", e);
      }
    }
    if (audioContextRef.current?.state === 'suspended') audioContextRef.current.resume().catch(()=>{});
  }, []);

  const stop = useCallback(() => {
    currentSettingsRef.current = null;
    if (audioContextRef.current) {
        stopAudio();
        if (audioContextRef.current.state === 'running') {
            audioContextRef.current.suspend();
        }
    }
  }, [stopAudio]);

  return useMemo(()=>({ initialize, start, stop, updateSettings }),[initialize,start,stop,updateSettings]);
};