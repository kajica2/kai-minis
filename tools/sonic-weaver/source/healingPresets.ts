import { HealingSessionPreset, NoiseType, HealingGoal } from './types';

export const healingPresets: HealingSessionPreset[] = [
  // 1. Quick Relaxation
  {
    id: 'h-preset-1',
    name: '5-Minute Mindful Break',
    duration: 5,
    goal: HealingGoal.Relax,
    baseSettings: {
      id: '', name: '',
      binaural: [{ id: 'b1', isPlaying: true, baseFreq: 120, beatFreq: 8, vol: 0.15, waveform: 'sine' }],
      isochronic: [],
      noise: [{ id: 'n1', isPlaying: true, type: NoiseType.Pink, vol: 0.07, filterFreq: 3000, filterQ: 1 }],
    },
  },
  // 2. Standard Focus
  {
    id: 'h-preset-2',
    name: '15-Minute Alpha Flow',
    duration: 15,
    goal: HealingGoal.Focus,
    baseSettings: {
      id: '', name: '',
      binaural: [{ id: 'b1', isPlaying: true, baseFreq: 110, beatFreq: 10, vol: 0.12, waveform: 'sine' }],
      isochronic: [{ id: 'i1', isPlaying: true, toneFreq: 220, pulseFreq: 10, vol: 0.08, waveform: 'sine' }],
      noise: [{ id: 'n1', isPlaying: true, type: NoiseType.Pink, vol: 0.05, filterFreq: 4000, filterQ: 1 }],
    },
  },
  // 3. Deep Meditation
  {
    id: 'h-preset-3',
    name: '30-Minute Deep Theta',
    duration: 30,
    goal: HealingGoal.Relax,
    baseSettings: {
      id: '', name: '',
      binaural: [{ id: 'b1', isPlaying: true, baseFreq: 136.1, beatFreq: 6, vol: 0.18, waveform: 'sine' }],
      isochronic: [],
      noise: [{ id: 'n1', isPlaying: true, type: NoiseType.Brown, vol: 0.1, filterFreq: 600, filterQ: 1.5 }],
    },
  },
  // 4. Sleep Aid
  {
    id: 'h-preset-4',
    name: '45-Minute Slow Pulse',
    duration: 45,
    goal: HealingGoal.Sleep,
    baseSettings: {
      id: '', name: '',
      binaural: [{ id: 'b1', isPlaying: true, baseFreq: 100, beatFreq: 4, vol: 0.2, waveform: 'sine' }],
      isochronic: [],
      noise: [{ id: 'n1', isPlaying: true, type: NoiseType.Brown, vol: 0.12, filterFreq: 400, filterQ: 1 }],
    },
  },
    // 5. Quick Focus Boost
  {
    id: 'h-preset-5',
    name: '10-Minute Beta Pulse',
    duration: 10,
    goal: HealingGoal.Focus,
    baseSettings: {
      id: '', name: '',
      binaural: [{ id: 'b1', isPlaying: true, baseFreq: 140, beatFreq: 15, vol: 0.1, waveform: 'sine' }],
      isochronic: [{ id: 'i1', isPlaying: true, toneFreq: 280, pulseFreq: 15, vol: 0.1, waveform: 'sine' }],
      noise: [{ id: 'n1', isPlaying: true, type: NoiseType.White, vol: 0.04, filterFreq: 4000, filterQ: 1 }],
    },
  },
  // 6. Nature Simulation
  {
    id: 'h-preset-6',
    name: '20-Minute Forest Bath',
    duration: 20,
    goal: HealingGoal.Relax,
    baseSettings: {
      id: '', name: '',
      binaural: [{ id: 'b1', isPlaying: true, baseFreq: 125, beatFreq: 7, vol: 0.1, waveform: 'sine' }],
      isochronic: [],
      noise: [{ id: 'n1', isPlaying: true, type: NoiseType.Brown, vol: 0.08, filterFreq: 800, filterQ: 2 }],
    },
  },
  // 7. Deep Sleep
  {
    id: 'h-preset-7',
    name: '60-Minute Delta Pulse',
    duration: 60,
    goal: HealingGoal.Sleep,
    baseSettings: {
      id: '', name: '',
      binaural: [{ id: 'b1', isPlaying: true, baseFreq: 100, beatFreq: 3, vol: 0.2, waveform: 'sine' }],
      isochronic: [],
      noise: [{ id: 'n1', isPlaying: true, type: NoiseType.Brown, vol: 0.15, filterFreq: 300, filterQ: 1 }],
    },
  },
  // 8. Study Aid
  {
    id: 'h-preset-8',
    name: '25-Minute Study Session',
    duration: 25,
    goal: HealingGoal.Focus,
    baseSettings: {
      id: '', name: '',
      binaural: [{ id: 'b1', isPlaying: true, baseFreq: 150, beatFreq: 18, vol: 0.1, waveform: 'sine' }],
      isochronic: [],
      noise: [{ id: 'n1', isPlaying: true, type: NoiseType.White, vol: 0.06, filterFreq: 4000, filterQ: 1 }],
    },
  },
  // 9. Anxiety Relief
  {
    id: 'h-preset-9',
    name: '15-Minute Gentle Pulse',
    duration: 15,
    goal: HealingGoal.Relax,
    baseSettings: {
      id: '', name: '',
      binaural: [{ id: 'b1', isPlaying: true, baseFreq: 130, beatFreq: 5, vol: 0.16, waveform: 'sine' }],
      isochronic: [],
      noise: [{ id: 'n1', isPlaying: true, type: NoiseType.Pink, vol: 0.09, filterFreq: 2500, filterQ: 1 }],
    },
  },
  // 10. Creativity
  {
    id: 'h-preset-10',
    name: '20-Minute Creative Spark',
    duration: 20,
    goal: HealingGoal.Focus,
    baseSettings: {
      id: '', name: '',
      binaural: [{ id: 'b1', isPlaying: true, baseFreq: 115, beatFreq: 9, vol: 0.11, waveform: 'sine' }],
      isochronic: [{ id: 'i1', isPlaying: true, toneFreq: 230, pulseFreq: 9, vol: 0.07, waveform: 'sawtooth' }],
      noise: [{ id: 'n1', isPlaying: true, type: NoiseType.Pink, vol: 0.05, filterFreq: 5000, filterQ: 1.2 }],
    },
  },
  // 11. Power Nap
  {
    id: 'h-preset-11',
    name: '30-Minute Power Nap',
    duration: 30,
    goal: HealingGoal.Sleep,
    baseSettings: {
      id: '', name: '',
      binaural: [{ id: 'b1', isPlaying: true, baseFreq: 120, beatFreq: 8, vol: 0.15, waveform: 'sine' }], // Starts Alpha, goes to Delta
      isochronic: [],
      noise: [{ id: 'n1', isPlaying: true, type: NoiseType.Brown, vol: 0.1, filterFreq: 500, filterQ: 1 }],
    },
  },
    // 12. Morning meditation
  {
    id: 'h-preset-12',
    name: '10-Minute Morning Calm',
    duration: 10,
    goal: HealingGoal.Relax,
    baseSettings: {
      id: '', name: '',
      binaural: [{ id: 'b1', isPlaying: true, baseFreq: 110, beatFreq: 10, vol: 0.1, waveform: 'sine' }],
      isochronic: [],
      noise: [{ id: 'n1', isPlaying: true, type: NoiseType.Pink, vol: 0.04, filterFreq: 6000, filterQ: 1 }],
    },
  },
];