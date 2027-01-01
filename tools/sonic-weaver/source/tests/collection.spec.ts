import { test, expect } from '@playwright/test';
import { soundscapeCollection, frameAt, layersAt } from '../soundscapeCollection';

test('twelve original presets have unique IDs, bounded layers and deterministic evolution', () => {
  expect(soundscapeCollection).toHaveLength(12);
  expect(new Set(soundscapeCollection.map(p=>p.id)).size).toBe(12);
  expect(new Set(soundscapeCollection.map(p=>p.name)).size).toBe(12);
  expect(soundscapeCollection.filter(p=>p.duration===null)).toHaveLength(4);
  expect(soundscapeCollection.filter(p=>p.duration!==null)).toHaveLength(8);
  for (const preset of soundscapeCollection) {
    expect(preset.description.length).toBeGreaterThan(20);
    const start=frameAt(preset,0);
    const middle=frameAt(preset,(preset.duration??100)/2);
    expect(frameAt(preset,-10)).toEqual(start);
    expect(frameAt(preset,(preset.duration??100)/2)).toEqual(middle);
    if (preset.duration) {
      expect(preset.duration).toBeGreaterThanOrEqual(60);
      expect(preset.duration).toBeLessThanOrEqual(120);
      expect(preset.frames).toHaveLength(4);
      expect(preset.frames[0].at).toBe(0);expect(preset.frames[3].at).toBe(1);
      expect(frameAt(preset,preset.duration+10)).toEqual(frameAt(preset,preset.duration));
      for (const key of Object.keys(start)) expect(middle[key as keyof typeof start]).not.toBe(start[key as keyof typeof start]);
    } else expect(middle).toEqual(start);
    for(let t=0;t<=(preset.duration??1);t+=2){
      const f=frameAt(preset,t);
      expect(Object.values(f).every(Number.isFinite)).toBeTruthy();
      expect(f.carrier).toBeGreaterThanOrEqual(25);
      expect(f.carrier).toBeLessThanOrEqual(480);
      expect(f.spread).toBeGreaterThanOrEqual(.1);
      expect(f.spread).toBeLessThanOrEqual(12);
      expect(f.stereoGain).toBeGreaterThanOrEqual(0);expect(f.stereoGain).toBeLessThanOrEqual(.08);
      expect(f.pulseGain).toBeGreaterThanOrEqual(0);expect(f.pulseGain).toBeLessThanOrEqual(.03);
      expect(f.noiseGain).toBeGreaterThanOrEqual(0);expect(f.noiseGain).toBeLessThanOrEqual(.04);
      expect(f.pulseRate).toBeGreaterThanOrEqual(.2);expect(f.pulseRate).toBeLessThanOrEqual(12);
      expect(f.cutoff).toBeGreaterThanOrEqual(100);expect(f.cutoff).toBeLessThanOrEqual(8000);
      const mix=layersAt(preset,t,'test');
      expect(mix.binaural[0].id).toBe('test-stereo');
      expect(mix.isochronic[0].id).toBe('test-pulse');
      expect(mix.noise[0].id).toBe('test-noise');
      expect([...mix.binaural,...mix.isochronic,...mix.noise].some(l=>l.isPlaying)).toBeTruthy();
    }
  }
});

test('timed collection changes actual audio parameters, records stereo and stops cleanly', async ({page})=>{
  await page.addInitScript(()=>{
    const targets:{kind:string,value:number}[]=[];
    const tags=new WeakMap<AudioParam,string>();
    const oscillator=AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator=function(){
      const node=oscillator.call(this);
      tags.set(node.frequency,'oscillator');
      return node;
    };
    const filter=AudioContext.prototype.createBiquadFilter;
    AudioContext.prototype.createBiquadFilter=function(){
      const node=filter.call(this);
      tags.set(node.frequency,'filter');
      return node;
    };
    const gain=AudioContext.prototype.createGain;
    AudioContext.prototype.createGain=function(){
      const node=gain.call(this);
      tags.set(node.gain,'gain');
      return node;
    };
    const original=AudioParam.prototype.setTargetAtTime;
    AudioParam.prototype.setTargetAtTime=function(value,start,constant){
      targets.push({kind:tags.get(this)??'other',value});
      return original.call(this,value,start,constant);
    };
    (window as any).collectionTargets=targets;
    if(navigator.mediaDevices) Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:()=>{throw Error('Unexpected mic request')}});
  });
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/tools/sonic-weaver/');
  const panel=page.locator('section[aria-labelledby="collection-title"]');
  const select=panel.getByLabel('Choose a soundscape');
  const play=panel.getByRole('button',{name:'Play preset'});
  const stop=panel.getByRole('button',{name:'Stop preset'});
  const record=page.getByRole('button',{name:'Record soundscape'});
  await expect(select.locator('option')).toHaveCount(12);
  await expect(record).toBeDisabled();
  await select.selectOption('tidal-copper');
  await expect(panel.getByText(/Evolving · 90s/)).toBeVisible();
  await play.click();
  await expect(panel.getByRole('status')).toHaveText('Playing Tidal Copper');
  await expect(record).toBeEnabled();
  const initial=await panel.getByTestId('collection-carrier').textContent();
  await record.click();
  await expect(page.getByRole('button',{name:'Stop recording'})).toBeEnabled();
  await expect(page.getByLabel('Recording elapsed time')).toHaveText('00:02',{timeout:7000});
  await expect(panel.getByTestId('collection-carrier')).not.toHaveText(initial!);
  const observed=await page.evaluate(()=>{
    const a=(window as any).collectionTargets;
    return ['oscillator','filter','gain'].map(kind=>new Set(a.filter((x:any)=>x.kind===kind).map((x:any)=>x.value)).size);
  });
  expect(observed.every(n=>n>2)).toBeTruthy();
  await page.getByRole('button',{name:'Stop recording'}).click();
  const download=page.getByRole('link',{name:'Download recording'});
  await expect(download).toBeVisible();
  const url=await download.getAttribute('href');
  const decoded=await page.evaluate(async(url)=>{
    const response=await fetch(url!);const context=new AudioContext();
    try{const buffer=await context.decodeAudioData(await response.arrayBuffer());
      return {channels:buffer.numberOfChannels,duration:buffer.duration,rms:Array.from({length:buffer.numberOfChannels},(_,i)=>{
        const data=buffer.getChannelData(i);return Math.sqrt(data.reduce((a,b)=>a+b*b,0)/data.length);
      })};
    }finally{await context.close();}
  },url);
  expect(decoded.channels).toBe(2);expect(decoded.duration).toBeGreaterThan(1.5);
  expect(decoded.rms.every(r=>r>.003&&r<.3)).toBeTruthy();
  console.log('Evolving decoded take',decoded,'parameter targets',observed);
  // Switch to a different preset while playing. No older timer can overwrite it.
  await select.selectOption('lantern-circuit'); await play.click();
  await expect(panel.getByRole('status')).toHaveText('Playing Lantern Circuit');
  await expect(panel.getByLabel('Evolution progress')).toHaveAttribute('max','60');
  await stop.click();
  await expect(panel.getByRole('status')).toContainText('Not playing');
  await expect(record).toBeDisabled();
  await page.waitForTimeout(700);
  await expect(record).toBeDisabled();
  await expect(download).toHaveAttribute('href',url!);
  // Static presets run only on user action and stop explicitly.
  await select.selectOption('paper-rain');await play.click();
  await expect(panel.getByRole('status')).toHaveText('Playing Paper Rain');
  await expect(panel.getByLabel('Preset elapsed time')).toHaveText('Continuous');
  await stop.click(); await expect(record).toBeDisabled();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
  expect(errors).toEqual([]);
});

test('timed collection auto-stops and manual edit cancels evolution',async({page})=>{
  await page.clock.install();
  await page.goto('/tools/sonic-weaver/');
  const panel=page.locator('section[aria-labelledby="collection-title"]');
  const select=panel.getByLabel('Choose a soundscape');
  const play=panel.getByRole('button',{name:'Play preset'});
  await select.selectOption('lantern-circuit');await play.click();
  await expect(panel.getByRole('status')).toContainText('Playing');
  await page.clock.fastForward(61_000);
  await expect(panel.getByRole('status')).toContainText('Not playing');
  await expect(page.getByRole('button',{name:'Record soundscape'})).toBeDisabled();
  await select.selectOption('tidal-copper');await play.click();
  const layer=page.getByRole('heading',{name:'Binaural Beats #1'}).locator('xpath=ancestor::div[.//button[@aria-pressed]][1]').locator('button[aria-pressed="true"]');
  await layer.click();
  await expect(panel.getByRole('status')).toContainText('Not playing');
  await page.clock.fastForward(95_000);
  // The manual pulse/noise layers stay on; the cancelled timer does not stop them.
  await expect(page.getByRole('button',{name:'Record soundscape'})).toBeEnabled();
});
