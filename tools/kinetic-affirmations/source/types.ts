export type FontFamily = 'serif' | 'sans' | 'mono';

export type SessionMode = 'kineticField' | 'thoughtReframing' | 'mindfulObservation' | 'somaticBreathing' | 'wordStorm' | 'textFocus' | 'subliminalField' | 'mindfulJournaling';

export type AnimationType = 'fadeInUp' | 'fadeInLeft' | 'zoomIn' | 'pulseIn';

export interface Word {
  id: number;
  text: string;
  top: number;
  left: number;
  size: number;
  opacity: number;
  delay: number;
  // New properties for dynamic animation
  rotation: number;
  duration: number;
  easing: string;
  animationType: AnimationType;
}

export interface WindowSize {
  width: number;
  height: number;
}

export interface Preset {
  name: string;
  affirmation: string;
  words: string[];
}

export interface CustomPreset {
    name: string;
    words: string[];
}

export interface SavedText {
    name: string;
    content: string;
}

export interface JournalEntry {
    id: number; // timestamp
    content: string;
    createdAt: string; // ISO string date
}

export type AmbientSoundType = 'none' | 'brown-noise';
export type BinauralBeatType = 'none' | 'alpha' | 'theta';

export interface SessionSettings {
  ambient: AmbientSoundType;
  binaural: BinauralBeatType;
  subliminal: boolean;
  visualSubliminal: boolean;
  fontFamily: FontFamily;
}