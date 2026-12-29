// This declaration is necessary because lamejs is loaded from a script tag
declare var lamejs: any;

import { PlatonicSolid, CelestialBase, NoiseType, BiorhythmValues } from '../types';
import { NOTE_RANGE } from '../constants';

const midiToFreq = (midi: number): number => {
  return Math.pow(2, (midi - 69) / 12) * 440;
};

export class AudioManager {
  private audioContext: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;

  // MP3 Recording state
  private scriptProcessor: ScriptProcessorNode | null = null;
  private isCurrentlyRecording = false;
  private mp3Encoder: any | null = null;
  private recordedMp3Buffers: Uint8Array[] = [];
  
  private activeOscillators: Map<string, OscillatorNode[]> = new Map();
  
  private noiseNodes: Map<NoiseType, { bufferSource: AudioBufferSourceNode; gain: GainNode; filter: BiquadFilterNode; }> = new Map();
  private waveNodes: {
    source: AudioBufferSourceNode;
    masterGain: GainNode;
    modulatedGain: GainNode;
    filter: BiquadFilterNode;
    lfo1: OscillatorNode;
    lfo1Gain: GainNode;
    lfo2: OscillatorNode;
    lfo2Gain: GainNode;
  } | null = null;

  // Filter Sweep LFO
  private filterSweepLfo: OscillatorNode | null = null;
  private filterSweepLfoGain: GainNode | null = null;
  private readonly FILTER_SWEEP_MIN_HZ = 20;
  private readonly FILTER_SWEEP_MAX_HZ = 20000;

  private isInitialized = false;
  private biorhythmValues: BiorhythmValues | null = null;

  constructor() {
    // Initialization is deferred until the first user interaction
  }
  
  public async initialize(): Promise<boolean> {
    if (this.isInitialized || typeof window === 'undefined') return this.isInitialized;

    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 44100 });
      
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }

      this.masterGain = this.audioContext.createGain();
      this.compressor = this.audioContext.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-24, this.audioContext.currentTime);
      this.compressor.knee.setValueAtTime(30, this.audioContext.currentTime);
      this.compressor.ratio.setValueAtTime(12, this.audioContext.currentTime);
      this.compressor.attack.setValueAtTime(0.003, this.audioContext.currentTime);
      this.compressor.release.setValueAtTime(0.25, this.audioContext.currentTime);
      
      // Setup MP3 recording pipeline
      const bufferSize = 4096;
      this.scriptProcessor = this.audioContext.createScriptProcessor(bufferSize, 1, 1);
      this.scriptProcessor.onaudioprocess = this.handleAudioProcess.bind(this);
      
      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.audioContext.destination);
      this.compressor.connect(this.scriptProcessor);
      this.scriptProcessor.connect(this.audioContext.destination); // Connect to destination to keep it processing

      this.setupNoiseGenerators();
      this.setupWaveGenerator();
      this.setupFilterSweepLfo();

      this.isInitialized = true;
      console.log("Audio Manager Initialized");
      return true;
    } catch (error) {
      console.error("Failed to initialize Audio Manager:", error);
      this.isInitialized = false;
      return false;
    }
  }

  private setupNoiseGenerators() {
    if (!this.audioContext || !this.masterGain) return;

    // White Noise
    const whiteNoiseBuffer = this.createNoiseBuffer(NoiseType.White);
    const whiteNoiseSource = this.audioContext.createBufferSource();
    whiteNoiseSource.buffer = whiteNoiseBuffer;
    whiteNoiseSource.loop = true;
    const whiteNoiseGain = this.audioContext.createGain();
    const whiteNoiseFilter = this.audioContext.createBiquadFilter();
    whiteNoiseGain.gain.setValueAtTime(0, this.audioContext.currentTime);
    whiteNoiseFilter.type = 'lowpass';
    whiteNoiseFilter.frequency.setValueAtTime(20000, this.audioContext.currentTime);
    whiteNoiseSource.connect(whiteNoiseGain).connect(whiteNoiseFilter).connect(this.masterGain);
    whiteNoiseSource.start();
    this.noiseNodes.set(NoiseType.White, { bufferSource: whiteNoiseSource, gain: whiteNoiseGain, filter: whiteNoiseFilter });

    // Brown Noise
    const brownNoiseBuffer = this.createNoiseBuffer(NoiseType.Brown);
    const brownNoiseSource = this.audioContext.createBufferSource();
    brownNoiseSource.buffer = brownNoiseBuffer;
    brownNoiseSource.loop = true;
    const brownNoiseGain = this.audioContext.createGain();
    const brownNoiseFilter = this.audioContext.createBiquadFilter();
    brownNoiseGain.gain.setValueAtTime(0, this.audioContext.currentTime);
    brownNoiseFilter.type = 'lowpass';
    brownNoiseFilter.frequency.setValueAtTime(20000, this.audioContext.currentTime);
    brownNoiseSource.connect(brownNoiseGain).connect(brownNoiseFilter).connect(this.masterGain);
    brownNoiseSource.start();
    this.noiseNodes.set(NoiseType.Brown, { bufferSource: brownNoiseSource, gain: brownNoiseGain, filter: brownNoiseFilter });
  }

  private setupWaveGenerator() {
    if (!this.audioContext || !this.masterGain) return;

    const context = this.audioContext;
    const now = context.currentTime;

    const waveNoiseBuffer = this.createNoiseBuffer(NoiseType.White);
    const source = context.createBufferSource();
    source.buffer = waveNoiseBuffer;
    source.loop = true;

    const masterGain = context.createGain();
    masterGain.gain.setValueAtTime(0, now);

    const modulatedGain = context.createGain();
    const maxVolume = 0.05;
    modulatedGain.gain.setValueAtTime(maxVolume / 2, now);

    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.setValueAtTime(5, now);
    filter.frequency.setValueAtTime(600, now);

    const lfo1 = context.createOscillator();
    lfo1.type = 'sine';
    lfo1.frequency.setValueAtTime(0.2, now);
    const lfo1Gain = context.createGain();
    lfo1Gain.gain.setValueAtTime(maxVolume / 2, now);

    const lfo2 = context.createOscillator();
    lfo2.type = 'sine';
    lfo2.frequency.setValueAtTime(0.25, now);
    const lfo2Gain = context.createGain();
    lfo2Gain.gain.setValueAtTime(400, now);

    source.connect(modulatedGain).connect(filter).connect(masterGain).connect(this.masterGain);
    
    lfo1.connect(lfo1Gain).connect(modulatedGain.gain);
    lfo2.connect(lfo2Gain).connect(filter.frequency);

    source.start(now);
    lfo1.start(now);
    lfo2.start(now);

    this.waveNodes = { source, masterGain, modulatedGain, filter, lfo1, lfo1Gain, lfo2, lfo2Gain };
}

  private setupFilterSweepLfo() {
    if (!this.audioContext) return;
    const context = this.audioContext;
    const now = context.currentTime;
    
    this.filterSweepLfo = context.createOscillator();
    this.filterSweepLfo.type = 'sawtooth';
    
    this.filterSweepLfoGain = context.createGain();

    const gainValue = (this.FILTER_SWEEP_MAX_HZ - this.FILTER_SWEEP_MIN_HZ) / 2;
    const baseFreq = (this.FILTER_SWEEP_MAX_HZ + this.FILTER_SWEEP_MIN_HZ) / 2;

    this.filterSweepLfoGain.gain.setValueAtTime(gainValue, now);
    this.filterSweepLfo.connect(this.filterSweepLfoGain);

    this.noiseNodes.get(NoiseType.White)?.filter.frequency.setValueAtTime(baseFreq, now);
    this.noiseNodes.get(NoiseType.Brown)?.filter.frequency.setValueAtTime(baseFreq, now);

    this.filterSweepLfo.start(now);
  }

  private createNoiseBuffer(type: NoiseType): AudioBuffer {
    if (!this.audioContext) throw new Error("AudioContext not initialized");
    const bufferSize = 2 * this.audioContext.sampleRate;
    const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
    const output = buffer.getChannelData(0);

    if (type === NoiseType.White) {
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }
    } else if (type === NoiseType.Brown) {
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = output[i];
        output[i] *= 3.5; // (roughly) compensate for gain
      }
    }
    return buffer;
  }
  
  public setBiorhythmModulation(values: BiorhythmValues | null) {
    this.biorhythmValues = values;
  }

  public playSolid(solid: PlatonicSolid, base: CelestialBase, temperature: number, variationRange: number) {
    if (!this.audioContext || !this.isInitialized || !this.masterGain) return;

    this.stopSolid(solid); // Stop previous sound for this solid
    
    const now = this.audioContext.currentTime;
    const chord = this.getChordForSolid(solid, base);
    const oscillators: OscillatorNode[] = [];
    
    // Biorhythm modulation
    const currentTemperature = this.biorhythmValues ? (this.biorhythmValues.emotional + 1.0) : temperature; // maps [-1, 1] to [0, 2]
    const currentVariationRange = this.biorhythmValues ? (this.biorhythmValues.physical + 1.0) * 5.0 : variationRange; // maps [-1, 1] to [0, 10]
    const currentReleaseTime = this.biorhythmValues ? 13.0 + (this.biorhythmValues.intellectual * 5.0) : 13.0; // maps to [8, 18]

    chord.forEach(midiNote => {
      const baseFreq = midiToFreq(midiNote);
      
      for (let i = 0; i < 3; i++) {
        const osc = this.audioContext!.createOscillator();
        const oscGain = this.audioContext!.createGain();
        osc.type = 'sine';

        const freqVariation = (Math.random() - 0.5) * currentVariationRange;
        const tempDetune = (Math.random() - 0.5) * currentTemperature * (i > 0 ? i * 2 : 1);
        osc.frequency.setValueAtTime(baseFreq + freqVariation + tempDetune, now);
        
        osc.connect(oscGain);
        oscGain.connect(this.masterGain!);

        const attackTime = 7.0;
        const sustainDuration = 2.0;

        const peakGain = 0.15 / chord.length;

        const attackEndTime = now + attackTime;
        const releaseStartTime = attackEndTime + sustainDuration;
        const releaseEndTime = releaseStartTime + currentReleaseTime;

        oscGain.gain.setValueAtTime(0, now);
        oscGain.gain.linearRampToValueAtTime(peakGain, attackEndTime);
        oscGain.gain.setValueAtTime(peakGain, releaseStartTime);
        oscGain.gain.linearRampToValueAtTime(0, releaseEndTime);
        
        osc.start(now);
        osc.stop(releaseEndTime + 0.1);
        oscillators.push(osc);
      }
    });

    this.activeOscillators.set(solid, oscillators);
  }

  public stopSolid(solid: PlatonicSolid) {
    const oscillators = this.activeOscillators.get(solid);
    if (oscillators && this.audioContext) {
      const now = this.audioContext.currentTime;
      oscillators.forEach(osc => {
        try {
          osc.stop(now);
        } catch (e) {
          // Oscillator might already be stopped
        }
      });
      this.activeOscillators.delete(solid);
    }
  }

  private getChordForSolid(solid: PlatonicSolid, base: CelestialBase): number[] {
    const root = base === CelestialBase.Moon ? NOTE_RANGE[0] : NOTE_RANGE[4]; // C2 or E2
    const quality = base === CelestialBase.Moon ? [0, 3, 7] : [0, 4, 7]; // Minor or Major triad
    
    const getNote = (interval: number) => root + interval;

    switch (solid) {
      case PlatonicSolid.Tetrahedron: return [getNote(quality[0]), getNote(quality[1]), getNote(quality[2])];
      case PlatonicSolid.Cube: return [getNote(quality[0]), getNote(quality[1]), getNote(quality[2]), getNote(10)];
      case PlatonicSolid.Octahedron: return [getNote(quality[0]), getNote(quality[1]), getNote(quality[2]), getNote(11), getNote(14)];
      case PlatonicSolid.Dodecahedron: return [getNote(quality[0]), getNote(quality[2]), getNote(11), getNote(14), getNote(17), getNote(21)];
      case PlatonicSolid.Icosahedron: return [getNote(quality[0]), getNote(quality[1]), getNote(quality[2]), getNote(11), getNote(14), getNote(16), getNote(19)];
    }
  }

  public panicStop() {
    if (!this.audioContext || !this.isInitialized) return;
    const now = this.audioContext.currentTime;
    
    this.activeOscillators.forEach((oscs) => {
        oscs.forEach(osc => {
          try {
             osc.stop(now);
          } catch(e) {}
        });
    });
    this.activeOscillators.clear();
  }

  public setMasterVolume = (value: number) => {
    if (this.masterGain?.gain && this.audioContext) {
      this.masterGain.gain.linearRampToValueAtTime(value, this.audioContext.currentTime + 0.05);
    }
  };
  public setNoiseVolume = (type: NoiseType, value: number) => {
    if (this.noiseNodes.get(type)?.gain.gain && this.audioContext) {
      this.noiseNodes.get(type)?.gain.gain.linearRampToValueAtTime(value, this.audioContext.currentTime + 0.05);
    }
  };
  public setNoiseFilter = (type: NoiseType, value: number) => {
    if (this.noiseNodes.get(type)?.filter.frequency && this.audioContext) {
      this.noiseNodes.get(type)?.filter.frequency.linearRampToValueAtTime(value, this.audioContext.currentTime + 0.05);
    }
  };
  public setNoisePersistence = (value: number) => {
    if (this.audioContext) {
      const now = this.audioContext.currentTime + 0.05;
      this.noiseNodes.get(NoiseType.White)?.filter.Q.linearRampToValueAtTime(value, now);
      this.noiseNodes.get(NoiseType.Brown)?.filter.Q.linearRampToValueAtTime(value, now);
    }
  };
  
  public toggleWaves(active: boolean) {
    if (!this.audioContext || !this.waveNodes) return;
    const now = this.audioContext.currentTime;
    const { masterGain } = this.waveNodes;
    const targetGain = active ? 1.0 : 0;
    
    masterGain.gain.linearRampToValueAtTime(targetGain, now + 1.0);
  }

  public toggleFilterSweep(enabled: boolean, duration: number) {
    if (!this.audioContext || !this.filterSweepLfo || !this.filterSweepLfoGain) return;
    const now = this.audioContext.currentTime;

    const lfoFreq = 1 / duration;
    this.filterSweepLfo.frequency.linearRampToValueAtTime(lfoFreq, now + 0.1);

    const whiteFilterFreq = this.noiseNodes.get(NoiseType.White)?.filter.frequency;
    const brownFilterFreq = this.noiseNodes.get(NoiseType.Brown)?.filter.frequency;

    if (enabled) {
      if (whiteFilterFreq) this.filterSweepLfoGain.connect(whiteFilterFreq);
      if (brownFilterFreq) this.filterSweepLfoGain.connect(brownFilterFreq);
    } else {
      try {
        if (whiteFilterFreq) this.filterSweepLfoGain.disconnect(whiteFilterFreq);
        if (brownFilterFreq) this.filterSweepLfoGain.disconnect(brownFilterFreq);
      } catch (e) {
        // Disconnect can throw an error if not connected, which is fine.
      }
    }
  }
  
  private handleAudioProcess(event: AudioProcessingEvent) {
    if (!this.isCurrentlyRecording || !this.mp3Encoder) return;

    const inputData = event.inputBuffer.getChannelData(0);
    const samples = new Int16Array(inputData.length);

    for (let i = 0; i < inputData.length; i++) {
      samples[i] = Math.max(-1, Math.min(1, inputData[i])) * 0x7FFF;
    }

    const mp3buf = this.mp3Encoder.encodeBuffer(samples);
    if (mp3buf.length > 0) {
      this.recordedMp3Buffers.push(mp3buf);
    }
  }

  public startRecording() {
    if (this.isCurrentlyRecording || !this.audioContext) return;
    
    this.mp3Encoder = new lamejs.Mp3Encoder(1, this.audioContext.sampleRate, 128);
    this.recordedMp3Buffers = [];
    this.isCurrentlyRecording = true;
    console.log("MP3 recording started.");
  }

  public stopRecording(): Promise<string> {
    return new Promise(resolve => {
        if (!this.isCurrentlyRecording || !this.mp3Encoder) {
            resolve("");
            return;
        }
        
        this.isCurrentlyRecording = false;
        
        const finalMp3buf = this.mp3Encoder.flush();
        if (finalMp3buf.length > 0) {
          this.recordedMp3Buffers.push(finalMp3buf);
        }
        
        const blob = new Blob(this.recordedMp3Buffers, { type: 'audio/mpeg' });
        const url = URL.createObjectURL(blob);
        resolve(url);

        this.mp3Encoder = null;
        console.log("MP3 recording stopped.");
    });
  }
}
