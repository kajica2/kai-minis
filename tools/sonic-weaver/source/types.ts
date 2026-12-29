export enum NoiseType {
  White = 'white',
  Pink = 'pink',
  Brown = 'brown',
}

export interface BinauralSettings {
  id: string;
  isPlaying: boolean;
  baseFreq: number;
  beatFreq: number;
  vol: number;
  waveform: OscillatorType;
}

export interface IsochronicSettings {
  id: string;
  isPlaying: boolean;
  toneFreq: number;
  pulseFreq: number;
  vol: number;
  waveform: OscillatorType;
}

export interface NoiseSettings {
  id: string;
  isPlaying: boolean;
  type: NoiseType;
  vol: number;
  filterFreq: number;
  filterQ: number;
}

// --- Breathing Pacer Types ---
export type BreathingPatternName = 'Calm' | 'Box' | '4-7-8';
export type BreathingPhase = 'inhale' | 'hold-in' | 'exhale' | 'hold-out';

export interface BreathingPattern {
  name: BreathingPatternName;
  sequence: { phase: BreathingPhase; duration: number }[];
}

export interface BreathingSettings {
  isPlaying: boolean;
  pattern: BreathingPatternName;
}


export interface Preset {
  id: string;
  name: string;
  binaural: BinauralSettings[];
  isochronic: IsochronicSettings[];
  noise: NoiseSettings[];
}

export enum HealingGoal {
  Relax = 'Relax',
  Focus = 'Focus',
  Sleep = 'Sleep',
}

export interface HealingSessionPreset {
  id: string;
  name: string;
  duration: number; // in minutes
  goal: HealingGoal;
  baseSettings: Preset;
}