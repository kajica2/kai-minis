import { NoiseType, Preset } from './types';

// Original sound-design parameters. No samples, melodies, claims or model calls.
// Four static studies and eight changing three-layer studies; frame time is
// normalized to the preset's duration, then interpolated with smoothstep.
export type SoundFrame = {
  carrier: number; spread: number; stereoGain: number;
  pulseTone: number; pulseRate: number; pulseGain: number;
  cutoff: number; noiseGain: number;
};
type Keyframe = { at: number; frame: SoundFrame };
export type Soundscape = {
  id: string; name: string; description: string; duration: number | null;
  oscillator: OscillatorType; pulseWave: OscillatorType; noise: NoiseType; frames: Keyframe[];
};
const f = (carrier:number, spread:number, stereoGain:number, pulseTone:number, pulseRate:number, pulseGain:number, cutoff:number, noiseGain:number): SoundFrame =>
  ({carrier,spread,stereoGain,pulseTone,pulseRate,pulseGain,cutoff,noiseGain});
const fixed = (frame: SoundFrame): Keyframe[] => [{at:0,frame}];
const arc = (...frames: SoundFrame[]): Keyframe[] => frames.map((frame,i)=>({at:i/(frames.length-1),frame}));

export const soundscapeCollection: Soundscape[] = [
  {id:'copper-floor',name:'Copper Floor',description:'A deep, nearly still stereo sine foundation with a faint low pulse.',duration:null,oscillator:'sine',pulseWave:'sine',noise:NoiseType.Brown,frames:fixed(f(55,1.2,.065,82,1.3,.013,180,0))},
  {id:'glass-suspension',name:'Glass Suspension',description:'A clear, narrow stereo shimmer suspended over a soft high haze.',duration:null,oscillator:'sine',pulseWave:'sine',noise:NoiseType.Pink,frames:fixed(f(320,3.6,.035,470,1,.008,2500,.009))},
  {id:'paper-rain',name:'Paper Rain',description:'A filtered rain-like grain with a very quiet, warm tonal shadow.',duration:null,oscillator:'triangle',pulseWave:'sine',noise:NoiseType.Pink,frames:fixed(f(110,1.1,.012,150,1.4,0,950,.031))},
  {id:'soft-machinery',name:'Soft Machinery',description:'A small square-pulse machine behind a steady low stereo tone.',duration:null,oscillator:'triangle',pulseWave:'square',noise:NoiseType.Brown,frames:fixed(f(92,2,.032,174,3.2,.017,500,.008))},
  {id:'tidal-copper',name:'Tidal Copper',description:'A low foundation rises, the stereo field widens, grain becomes bright, then settles.',duration:90,oscillator:'sine',pulseWave:'sine',noise:NoiseType.Brown,frames:arc(
    f(54,1.2,.035,96,1,.007,220,.008),f(85,4.3,.052,150,2.8,.019,900,.024),
    f(120,7,.035,240,5,.018,3200,.020),f(72,2.2,.028,113,1.5,.008,430,.006))},
  {id:'glass-tide',name:'Glass Tide',description:'Slow upper-register shimmer expands into a bright wash and folds back to a small point.',duration:75,oscillator:'sine',pulseWave:'triangle',noise:NoiseType.Pink,frames:arc(
    f(260,1.4,.022,340,1.4,.008,850,.007),f(390,5.4,.032,490,4.7,.013,6800,.023),
    f(310,9,.029,420,2,.020,2100,.014),f(225,2,.015,300,.8,.006,650,.004))},
  {id:'subterranean',name:'Subterranean',description:'Slow pulses and opening lowpass grains suggest machinery moving through stone.',duration:120,oscillator:'triangle',pulseWave:'sine',noise:NoiseType.Brown,frames:arc(
    f(43,.7,.042,65,.5,.010,130,.008),f(68,2.6,.051,89,2.2,.020,420,.020),
    f(102,6.5,.026,147,4.4,.015,1600,.024),f(49,1,.030,71,.65,.005,180,.007))},
  {id:'silt-current',name:'Silt Current',description:'Granular low haze gradually gains edges while the tonal pair drifts upward.',duration:105,oscillator:'sine',pulseWave:'triangle',noise:NoiseType.Pink,frames:arc(
    f(83,2,.012,123,.9,.004,300,.020),f(146,3.4,.028,191,3.2,.016,1600,.038),
    f(220,7.2,.042,285,5.1,.011,4500,.026),f(108,1.3,.017,162,1.2,.006,550,.010))},
  {id:'lantern-circuit',name:'Lantern Circuit',description:'A measured pulse accelerates through a soft harmonic haze, then unwinds.',duration:60,oscillator:'triangle',pulseWave:'square',noise:NoiseType.Brown,frames:arc(
    f(125,1.2,.019,188,1.2,.010,260,.008),f(189,4,.033,286,6.8,.025,1440,.012),
    f(113,7.1,.026,355,9.2,.016,2850,.018),f(95,2.2,.018,142,.8,.007,400,.006))},
  {id:'silver-fog',name:'Silver Fog',description:'An airy filter sweep, high stereo pair and broken low pulses move in contrary directions.',duration:90,oscillator:'sine',pulseWave:'sine',noise:NoiseType.Pink,frames:arc(
    f(375,3.1,.025,120,4.9,.009,5100,.020),f(300,6.3,.042,215,2,.016,1700,.009),
    f(190,8.5,.022,305,5.6,.020,650,.033),f(340,2.5,.017,153,.7,.004,4800,.012))},
  {id:'distant-relay',name:'Distant Relay',description:'A shifting pulse rate crosses a narrow stereo layer and evolving noise texture.',duration:75,oscillator:'triangle',pulseWave:'triangle',noise:NoiseType.Pink,frames:arc(
    f(170,.5,.024,210,2.4,.010,600,.005),f(117,3,.037,380,8,.023,4900,.019),
    f(245,10,.025,160,3.5,.016,1800,.016),f(184,1.1,.019,290,1,.006,800,.009))},
  {id:'night-estuary',name:'Night Estuary',description:'A broad low-to-mid field gradually opens, softens, and dissolves into warm grain.',duration:120,oscillator:'sine',pulseWave:'sine',noise:NoiseType.Brown,frames:arc(
    f(64,1.7,.041,102,.65,.012,240,.012),f(136,6.7,.051,215,4.2,.019,2800,.026),
    f(220,8.4,.024,330,7.5,.028,6400,.019),f(78,1.8,.016,116,.6,.004,315,.008))},
];

const bounds: Record<keyof SoundFrame,[number,number]> = {
  carrier:[25,480],spread:[.1,12],stereoGain:[0,.08],pulseTone:[25,490],
  pulseRate:[.2,12],pulseGain:[0,.03],cutoff:[100,8000],noiseGain:[0,.04],
};
const clamp = (n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
export function frameAt(preset: Soundscape, seconds: number): SoundFrame {
  const frames=preset.frames;
  const progress=preset.duration ? clamp(seconds/preset.duration,0,1) : 0;
  const end=frames.findIndex(k=>k.at>=progress);
  const right=frames[end<0 ? frames.length-1 : end];
  const left=frames[Math.max(0,(end<0 ? frames.length-1 : end)-1)];
  const fraction=right.at===left.at ? 0 : (progress-left.at)/(right.at-left.at);
  const u=clamp(fraction,0,1), ease=u*u*(3-2*u);
  const result={} as SoundFrame;
  (Object.keys(bounds) as (keyof SoundFrame)[]).forEach(key=>{
    result[key]=clamp(left.frame[key]+(right.frame[key]-left.frame[key])*ease,...bounds[key]);
  });
  return result;
}

export function layersAt(preset:Soundscape, seconds:number, runId:string): Preset {
  const frame=frameAt(preset,seconds);
  const used=(key:keyof SoundFrame)=>preset.frames.some(k=>k.frame[key]>0);
  return {
    id:preset.id,name:preset.name,
    binaural:[{id:runId+'-stereo',isPlaying:used('stereoGain'),baseFreq:frame.carrier,beatFreq:frame.spread,vol:frame.stereoGain,waveform:preset.oscillator}],
    isochronic:[{id:runId+'-pulse',isPlaying:used('pulseGain'),toneFreq:frame.pulseTone,pulseFreq:frame.pulseRate,vol:frame.pulseGain,waveform:preset.pulseWave}],
    noise:[{id:runId+'-noise',isPlaying:used('noiseGain'),type:preset.noise,vol:frame.noiseGain,filterFreq:frame.cutoff,filterQ:.7}],
  };
}
