export type FontFamily = 'serif' | 'sans' | 'mono';

export type SessionMode = 'kineticField' | 'thoughtReframing' | 'mindfulObservation' | 'somaticBreathing' | 'wordStorm' | 'textFocus' | 'subliminalField' | 'mindfulJournaling';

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