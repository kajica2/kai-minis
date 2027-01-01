import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('records audible internal stereo mix, previews, downloads and frees each take', async ({ page }) => {
  // Observe actual native capture nodes and fail if recording tries a microphone.
  await page.addInitScript(() => {
    const destinations: MediaStream[] = [];
    const original = AudioContext.prototype.createMediaStreamDestination;
    AudioContext.prototype.createMediaStreamDestination = function () {
      const node = original.call(this);
      destinations.push(node.stream);
      return node;
    };
    Object.assign(window, { recordingTestStreams: destinations });
    if (navigator.mediaDevices) Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      value: () => { throw new Error('Unexpected microphone request'); },
    });
  });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/tools/sonic-weaver/');
  const record = page.getByRole('button', { name: 'Record soundscape' });
  const stop = page.getByRole('button', { name: 'Stop recording' });
  const preview = page.getByLabel('Preview recorded soundscape');
  const download = page.getByRole('link', { name: 'Download recording' });
  await expect(record).toBeDisabled();
  await expect(stop).toBeDisabled();
  // Select a default original sine layer; no song, samples or mic involved.
  const layer = page.getByRole('heading', { name: 'Binaural Beats #1' }).locator('xpath=ancestor::div[.//button[@aria-pressed]][1]').locator('button[aria-pressed="false"]');
  await layer.click();
  await expect(record).toBeEnabled();
  await record.click();
  await expect(stop).toBeEnabled();
  // Deliberately capture >1 second of the synthetic layer, with time for its fade-in.
  await expect(page.getByLabel('Recording elapsed time')).toHaveText('00:01', { timeout: 5000 });
  await stop.click();
  await expect(download).toBeVisible();
  await expect(record).toBeEnabled();
  const firstUrl = await download.getAttribute('href');
  expect(firstUrl).toMatch(/^blob:/);

  const audio = await page.evaluate(async url => {
    const response = await fetch(url!);
    const blob = await response.blob();
    const context = new AudioContext();
    try {
      const decoded = await context.decodeAudioData(await blob.arrayBuffer());
      const rms = Array.from({length:decoded.numberOfChannels}, (_, index) => {
        const channel = decoded.getChannelData(index);
        return Math.sqrt(channel.reduce((sum, sample) => sum + sample * sample, 0) / channel.length);
      });
      return { duration: decoded.duration, channels: decoded.numberOfChannels, type: blob.type, size: blob.size, rms };
    } finally { await context.close(); }
  }, firstUrl);
  expect(audio.type).toMatch(/^audio\/(webm|ogg|mp4)/);
  expect(audio.duration).toBeGreaterThan(0.8);
  expect(audio.duration).toBeLessThan(3.5);
  expect(audio.channels).toBe(2);
  expect(audio.rms.every(rms => rms > 0.005 && rms < 0.15)).toBeTruthy();
  expect(audio.size).toBeGreaterThan(1000);
  console.log('Decoded take:', audio);
  await expect(preview).toBeVisible();
  // Native playback really starts; do not request a microphone or audio upload.
  await preview.evaluate(async (element: HTMLAudioElement) => { await element.play(); });
  await expect.poll(() => preview.evaluate((element: HTMLAudioElement) => element.currentTime)).toBeGreaterThan(0.05);
  await preview.evaluate((element: HTMLAudioElement) => element.pause());

  const downloaded = page.waitForEvent('download');
  await download.click();
  const file = await downloaded;
  const extension = ({ 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a' })[audio.type.split(';')[0]];
  expect(file.suggestedFilename()).toMatch(new RegExp('\\.' + extension + '$'));
  const bytes = await readFile((await file.path())!);
  expect(bytes.byteLength).toEqual(audio.size);
  const header = bytes.subarray(0, 16);
  if (extension === 'webm') expect(header.subarray(0, 4).toString('hex')).toEqual('1a45dfa3');
  if (extension === 'ogg') expect(header.subarray(0, 4).toString()).toEqual('OggS');
  if (extension === 'm4a') expect(header.subarray(4, 8).toString()).toEqual('ftyp');
  await expect.poll(() => page.evaluate(() => (window as any).recordingTestStreams.flatMap((s: MediaStream) => s.getTracks()).every((t: MediaStreamTrack) => t.readyState === 'ended'))).toBeTruthy();

  // A second take uses a fresh stream, replaces the old URL and keeps live controls working.
  await record.click();
  await expect(stop).toBeEnabled();
  await expect(page.getByLabel('Recording elapsed time')).toHaveText('00:01', { timeout: 5000 });
  await stop.click();
  await expect.poll(() => download.getAttribute('href')).not.toEqual(firstUrl);
  await expect.poll(() => page.evaluate(async url => { try { await fetch(url!); return false; } catch { return true; } }, firstUrl)).toBeTruthy();
  expect(await page.evaluate(() => (window as any).recordingTestStreams.length)).toBe(2);
  expect(await page.evaluate(() => (window as any).recordingTestStreams.flatMap((s: MediaStream) => s.getTracks()).every((t: MediaStreamTrack) => t.readyState === 'ended'))).toBeTruthy();
  await expect(record).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBeTruthy();
  expect(errors).toEqual([]);
});

test('unsupported MediaRecorder has a clear disabled state', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'MediaRecorder', { value: undefined }));
  await page.goto('/tools/sonic-weaver/');
  await expect(page.getByRole('button', { name: 'Record soundscape' })).toBeDisabled();
  await expect(page.getByText('Recording is not available in this browser.')).toBeVisible();
});
