import React, { useState } from 'react';
import { Soundscape, soundscapeCollection, frameAt } from '../soundscapeCollection';

export type ActiveSoundscape = { preset:Soundscape; elapsed:number };
const secondsText=(n:number)=>Math.floor(n/60).toString().padStart(2,'0')+':'+Math.floor(n%60).toString().padStart(2,'0');
export function SoundscapeCollection({active,onPlay,onStop}:{
  active:ActiveSoundscape|null; onPlay:(preset:Soundscape)=>void; onStop:()=>void;
}) {
  const [selected,setSelected]=useState(soundscapeCollection[0].id);
  const preset=soundscapeCollection.find(p=>p.id===selected)!;
  const displayed=active?.preset ?? preset;
  const frame=frameAt(displayed,active?.elapsed ?? 0);
  return <section aria-labelledby="collection-title" className="space-y-4 bg-gray-800/50 backdrop-blur-sm p-4 sm:p-6 rounded-2xl shadow-lg border border-gray-700">
    <div>
      <p className="text-xs uppercase font-semibold tracking-wider text-teal-300">Sound design collection · 12 presets</p>
      <h2 id="collection-title" className="text-xl font-bold text-white mt-1">Still &amp; In Motion</h2>
      <p className="text-sm text-gray-300 mt-1">Four static soundscapes and eight slowly evolving studies. Original procedural tones, pulses and filtered noise. Start with a low listening volume.</p>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <label htmlFor="collection-selection" className="block text-sm text-gray-300 mb-2">Choose a soundscape</label>
        <select id="collection-selection" value={selected} onChange={e=>setSelected(e.target.value)} className="w-full min-h-12 rounded-lg px-3 py-2 bg-gray-700 text-white border border-gray-600 focus-visible:ring-2 focus-visible:ring-teal-300">
          <optgroup label="Static · plays until stopped">{soundscapeCollection.filter(p=>!p.duration).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>
          <optgroup label="Evolving · timed studies">{soundscapeCollection.filter(p=>p.duration).map(p=><option key={p.id} value={p.id}>{p.name} · {p.duration}s</option>)}</optgroup>
        </select>
        <p className="text-sm text-gray-200 mt-2"><strong>{preset.duration ? 'Evolving · '+preset.duration+'s' : 'Static · continuous'}</strong> — {preset.description}</p>
      </div>
      <div className="flex flex-wrap gap-2 items-start">
        <button type="button" onClick={()=>onPlay(preset)} className="min-h-11 px-4 py-3 rounded-md bg-teal-600 hover:bg-teal-700 focus-visible:ring-2 focus-visible:ring-teal-300 text-white font-semibold">Play preset</button>
        <button type="button" onClick={onStop} disabled={!active} className="min-h-11 px-4 py-3 rounded-md bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-red-300 text-white font-semibold">Stop preset</button>
      </div>
    </div>
    <div className="border border-gray-700 rounded-lg p-3 bg-gray-900/40">
      <p role="status" className="text-sm text-gray-300">{active ? 'Playing '+displayed.name : 'Not playing. Choose and play a preset.'}</p>
      {active && <div className="mt-2">
        <p className="font-mono text-teal-200" aria-label="Preset elapsed time">{displayed.duration ? secondsText(active.elapsed)+' / '+secondsText(displayed.duration) : 'Continuous'}</p>
        {displayed.duration && <progress aria-label="Evolution progress" value={active.elapsed} max={displayed.duration} className="w-full mt-2 accent-teal-500" />}
      </div>}
      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3 text-sm text-gray-300">
        <div><dt>Stereo carrier</dt><dd data-testid="collection-carrier" className="font-mono text-white">{frame.carrier.toFixed(2)} Hz</dd></div>
        <div><dt>Stereo spread</dt><dd data-testid="collection-spread" className="font-mono text-white">{frame.spread.toFixed(2)} Hz</dd></div>
        <div><dt>Pulse rate</dt><dd data-testid="collection-pulse" className="font-mono text-white">{frame.pulseRate.toFixed(2)} Hz</dd></div>
        <div><dt>Noise filter</dt><dd data-testid="collection-cutoff" className="font-mono text-white">{frame.cutoff.toFixed(0)} Hz</dd></div>
      </dl>
    </div>
    <p className="text-xs text-gray-400">Playing a new preset replaces the mix. Timed studies stop at the end. Editing a manual sound layer ends preset automation while preserving the current layer settings. Record any preset using the recorder above.</p>
  </section>;
}
