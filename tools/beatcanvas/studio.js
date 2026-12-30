import { titleEditor } from './titles.js';
import { exportMp4, mp4Type } from './mp4.js?v=7';
import { fullClip, trim, fadePoints, formatTime, gainAt, scheduleGain } from './clip.js';
import { clipControls } from './clip-controls.js?v=4';
import { initI18n, t } from './i18n.js?v=1';

const $ = (selector) => document.querySelector(selector);
const formats = {
  vertical: { ratio: '9:16', width: 1080, height: 1920 },
  square: { ratio: '1:1', width: 1080, height: 1080 },
  horizontal: { ratio: '16:9', width: 1920, height: 1080 },
};
const assets = {
  audio: { demo: 'Nocni-signal.mp3', name: 'Noćni signal.mp3', error: 'error.audio' },
  image: { demo: 'Nocni-signal.webp', name: 'Noćni signal.webp', error: 'error.image' },
  video: { demo: 'Ljubicasti-horizont.mp4', name: 'Ljubičasti horizont.mp4', error: 'error.video' },
};
const slots = Object.fromEntries(Object.keys(assets).map((kind) => {
  const card = $(`[data-kind="${kind}"]`);
  const caption = card.querySelector('.file-name');
  const error = document.createElement('p');
  error.className = 'media-error';
  error.setAttribute('role', 'status');
  error.hidden = true;
  card.after(error);
  return [kind, {
    card, caption, error,
    formats: caption.textContent,
    input: card.querySelector('input'),
    pick: card.querySelector('.pick-file'),
    remove: card.querySelector('.remove-file'),
    current: null,
    pending: null,
    dragDepth: 0,
  }];
}));
const stage = $('#stage');
const frame = $('#frame');
const canvas = $('#wave-canvas');
const graph = canvas.getContext('2d');
let palette = {};
function readPalette() {
  const cs = getComputedStyle(document.documentElement);
  const value = (name) => cs.getPropertyValue(name).trim();
  palette = {
    played: value('--accent'),
    upcoming: value('--upcoming'),
    grid: value('--graph-grid'),
    shade: value('--graph-shade'),
    fill: value('--graph-fill'),
    tint: value('--graph-tint'),
    playhead: value('--text')
  };
}
readPalette();
const play = $('#play');
const icon = $('#play-icon');
const restart = $('#restart');
const loop = $('#loop-clip');
const seek = $('#seek');
const startTime = $('#current-time');
const durationText = $('#duration');
const intensity = $('#intensity');
const intensityText = $('#intensity-value');
const demo = $('#demo');
const full = $('#fullscreen');
const exitFull = $('#exit-fullscreen');
const waveHint = $('#wave-hint');
const editor = $('#editor');
const formatButtons = document.querySelectorAll('[data-format]');
const exportButton = $('#export');
const exportPanel = $('#export-panel');
const exportStatus = $('#export-status');
const exportProgress = $('#export-progress');
const download = $('#download-mp4');
const cancelExport = $('#cancel-export');
const themeToggle = $('#theme-toggle');
let audioContext;
let tick = 0;
let waitingForAudio = false;
let dimensions = { width: 0, height: 0, scale: 1 };
let wavePath;
let format = formats.vertical;
let exportRequest;
let downloadUrl;
const controls = clipControls(changeClip);

function caption(slot, text) {
  slot.caption.textContent = text;
  slot.caption.title = text;
}

function mediaError(slot, message = '') {
  slot.error.hidden = !message;
  slot.error.textContent = message;
}

function metadata(element, eventName, source, signal) {
  return new Promise((resolve, reject) => {
    const finish = (success) => {
      clearTimeout(timeout);
      element.removeEventListener(eventName, ready);
      element.removeEventListener('error', fail);
      signal.removeEventListener('abort', fail);
      if (success) resolve();
      else reject(new Error('Media could not load'));
    };
    const ready = () => finish(true);
    const fail = () => finish(false);
    const timeout = setTimeout(fail, 12_000);
    element.addEventListener(eventName, ready);
    element.addEventListener('error', fail);
    signal.addEventListener('abort', fail);
    element.src = source;
  });
}

function dispose(source) {
  if (!source) return;
  const { element } = source;
  if (element instanceof HTMLMediaElement) element.pause();
  source.inputNode?.disconnect();
  source.gain?.disconnect();
  element.removeAttribute('src');
  if (element instanceof HTMLMediaElement) element.load();
  element.remove();
  if (source.file) URL.revokeObjectURL(source.url);
}

function isImageFile(file) {
  if (!file) return false;
  if (file.type && file.type.startsWith('image/')) return true;
  return /\.(png|jpe?g|webp|avif|gif|svg)$/i.test(file.name || '');
}

function isVideoFile(file) {
  if (!file) return false;
  if (file.type && file.type.startsWith('video/')) return true;
  return /\.(mp4|webm|mov|m4v|ogv)$/i.test(file.name || '');
}

function mediaKindFor(kind, file) {
  if (kind === 'video' && isImageFile(file)) return 'image';
  if (kind === 'image' && isVideoFile(file)) return 'video';
  return kind;
}

async function loadMedia(kind, file = null) {
  const slot = slots[kind];
  const mediaKind = mediaKindFor(kind, file);
  const asset = assets[mediaKind];
  const { demo: demoFile, name: demoLabel } = asset;
  const error = t(asset.error);
  slot.pending?.abort();
  const request = new AbortController();
  slot.pending = request;
  caption(slot, t('loading'));
  mediaError(slot);
  slot.card.setAttribute('aria-busy', 'true');
  exportButton.disabled = true;

  const element = document.createElement(mediaKind === 'image' ? 'img' : mediaKind);
  const url = file ? URL.createObjectURL(file) : `./demo/${demoFile}`;
  const source = { element, file, url, kind: mediaKind, name: file?.name || demoLabel, analysis: null, analyzing: false };
  if (mediaKind === 'image') {
    element.alt = '';
    element.draggable = false;
  } else {
    element.preload = mediaKind === 'video' ? 'auto' : 'metadata';
    if (mediaKind === 'video') {
      element.defaultMuted = true;
      element.muted = true;
      element.loop = true;
      element.autoplay = true;
      element.playsInline = true;
      element.setAttribute('aria-hidden', 'true');
    }
  }

  try {
    await metadata(element, mediaKind === 'image' ? 'load' : 'loadedmetadata', url, request.signal);
    if (slot.pending !== request) {
      dispose(source);
      return;
    }
    if (mediaKind !== 'image' && !(Number.isFinite(element.duration) && element.duration > 0)) {
      throw new Error('No finite media duration');
    }
    if (mediaKind === 'video' && !element.videoWidth) throw new Error('No video track');
  } catch {
    dispose(source);
    if (slot.pending !== request) return;
    mediaError(slot, error);
    caption(slot, slot.current?.name ?? slot.formats);
    return;
  } finally {
    if (slot.pending === request) {
      slot.pending = null;
      slot.card.removeAttribute('aria-busy');
      update();
    }
  }

  const previous = slot.current;
  slot.current = source;
  invalidateExport();
  dispose(previous);
  caption(slot, source.name);
  slot.remove.hidden = false;

  if (kind === 'audio') {
    source.clip = fullClip(element.duration);
    loop.setAttribute('aria-pressed', 'false');
    controls.setClip(source.clip);
    element.hidden = true;
    document.body.append(element);
    installAudioEvents(source);
    analyze(source);
  } else {
    $(kind === 'video' ? '#background' : '#foreground').replaceChildren(element);
    element.addEventListener('error', () => {
      if (slot.current === source) mediaError(slot, error);
    });
  }
  syncVideo(true);
  update();
}

function removeMedia(kind) {
  const slot = slots[kind];
  slot.pending?.abort();
  slot.pending = null;
  slot.card.removeAttribute('aria-busy');
  const previous = slot.current;
  slot.current = null;
  invalidateExport();
  dispose(previous);
  caption(slot, slot.formats);
  mediaError(slot);
  slot.remove.hidden = true;
  slot.pick.focus();
  if (kind === 'audio') {
    controls.setClip(null);
    loop.setAttribute('aria-pressed', 'false');
    waitingForAudio = false;
    rebuildWave();
    syncVideo(true);
  }
  update();
}

function installAudioEvents(source) {
  const { element } = source;
  waitingForAudio = false;
  element.addEventListener('durationchange', () => {
    if (slots.audio.current !== source || !Number.isFinite(element.duration) || element.duration <= 0) return;
    const { clip } = source;
    if (clip.duration === element.duration) return;
    const next = { ...clip, duration: element.duration, start: Math.min(clip.start, Math.max(0, element.duration - .1)) };
    source.clip = trim(next, 'end', clip.end === clip.duration ? element.duration : clip.end);
    controls.setClip(source.clip);
    refreshGain(source);
    update();
  });
  element.addEventListener('timeupdate', () => {
    if (slots.audio.current === source && playing(element)) finishSelection(source);
  });
  for (const name of ['playing', 'waiting', 'pause', 'ended', 'seeking', 'seeked', 'error']) {
    element.addEventListener(name, () => {
      if (slots.audio.current !== source) return;
      if (name === 'playing') waitingForAudio = false;
      if (name === 'waiting') waitingForAudio = true;
      if (name === 'error') mediaError(slots.audio, t('error.audio'));
      if (name === 'ended' && element.ended) finishSelection(source);
      if (name === 'playing' || name === 'seeked') refreshGain(source);
      syncVideo(name === 'playing' || name === 'seeking' || name === 'seeked');
      update();
    });
  }
}

async function analyze(source) {
  source.analyzing = true;
  rebuildWave();

  try {
    const Decoder = window.AudioContext || window.webkitAudioContext;
    audioContext ??= new Decoder();
    const bytes = source.file ? await source.file.arrayBuffer() : await fetch(source.url).then((response) => {
      if (!response.ok) throw new Error('Demo audio is unavailable');
      return response.arrayBuffer();
    });
    if (slots.audio.current !== source) return;
    const buffer = await audioContext.decodeAudioData(bytes);
    if (slots.audio.current !== source) return;
    source.analysis = measureAudio(buffer);
    source.buffer = buffer;
  } catch {
    // Media playback can still work if the Web Audio decoder rejects the format.
  } finally {
    source.analyzing = false;
    if (slots.audio.current === source) {
      rebuildWave();
      update();
    }
  }
}

function measureAudio(buffer) {
  const windowSize = Math.max(1, Math.round(buffer.sampleRate / 50));
  const length = Math.ceil(buffer.length / windowSize);
  const peaks = new Float32Array(length);
  const levels = new Float32Array(length);
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, index) => buffer.getChannelData(index));
  let peakMax = 0;
  let levelMax = 0;
  let level = 0;
  for (let index = 0; index < length; index++) {
    const start = index * windowSize;
    const end = Math.min(buffer.length, start + windowSize);
    let peak = 0;
    let energy = 0;
    for (const channel of channels) {
      for (let sample = start; sample < end; sample += 3) {
        const amplitude = Math.abs(channel[sample]);
        peak = Math.max(peak, amplitude);
        energy += amplitude * amplitude;
      }
    }
    const rms = Math.sqrt(energy / (channels.length * Math.ceil((end - start) / 3)));
    level += (rms - level) * (rms > level ? .72 : .28);
    peaks[index] = peak;
    levels[index] = level;
    peakMax = Math.max(peak, peakMax);
    levelMax = Math.max(level, levelMax);
  }
  return { peaks, levels, peakMax, levelMax, rate: buffer.sampleRate / windowSize };
}

function rebuildWave() {
  const source = slots.audio.current;
  const analysis = source?.analysis;
  waveHint.hidden = Boolean(analysis);
  if (!source) waveHint.textContent = t('wave.add');
  else if (source.analyzing) waveHint.textContent = t('wave.analyzing');
  else waveHint.textContent = t('wave.unavailable');

  wavePath = null;
  const { width, height } = dimensions;
  if (!analysis || width <= 0 || height <= 0) return;

  const { peaks, peakMax } = analysis;
  const bars = Math.max(1, Math.floor(width / 4));
  wavePath = new Path2D();
  for (let bar = 0; bar < bars; bar++) {
    const first = Math.floor(bar * peaks.length / bars);
    const last = Math.max(first + 1, Math.floor((bar + 1) * peaks.length / bars));
    let peak = 0;
    for (let index = first; index < last; index++) peak = Math.max(peak, peaks[index]);
    const percentage = peakMax > 0 ? Math.pow(peak / peakMax, .64) : 0;
    const size = Math.max(2, percentage * (height - 15));
    wavePath.rect((bar + .5) * width / bars - 1, (height - size) / 2, 2, size);
  }
}

function paint(time, clip) {
  const { width, height, scale } = dimensions;
  if (!graph || !width || !height) return;
  graph.setTransform(scale, 0, 0, scale, 0, 0);
  graph.clearRect(0, 0, width, height);
  graph.fillStyle = palette.grid;
  for (let i = 1; i < 8; i++) graph.fillRect(Math.floor(width * i / 8), 0, 1, height);

  if (!clip) return;
  const x = seconds => seconds * width / clip.duration;
  const left = x(clip.start);
  const right = x(clip.end);
  const position = x(time);
  graph.fillStyle = palette.tint;
  graph.fillRect(left, 0, right - left, height);
  if (wavePath) {
    graph.fillStyle = palette.upcoming;
    graph.fill(wavePath);
    graph.save();
    graph.beginPath();
    graph.rect(left, 0, position - left, height);
    graph.clip();
    graph.fillStyle = palette.played;
    graph.fill(wavePath);
    graph.restore();
  }
  graph.fillStyle = palette.shade;
  graph.fillRect(0, 0, left, height);
  graph.fillRect(right, 0, width - right, height);
  if (clip.fadeIn || clip.fadeOut) {
    const { riseEnd, fallStart, peak } = fadePoints(clip);
    const top = height - 3 - peak * (height - 6);
    graph.beginPath();
    graph.moveTo(left, clip.fadeIn ? height - 3 : top);
    graph.lineTo(x(riseEnd), top);
    graph.lineTo(x(fallStart), top);
    graph.lineTo(right, clip.fadeOut ? height - 3 : top);
    graph.strokeStyle = palette.played;
    graph.lineWidth = 1.6;
    graph.stroke();
    graph.lineTo(right, 0);
    graph.lineTo(left, 0);
    graph.fillStyle = palette.fill;
    graph.fill();
  }
  graph.fillStyle = palette.playhead;
  graph.fillRect(Math.min(width - 1, Math.floor(position)), 0, 1.5, height);
}

function motionAt(time, analysis, strengthPercent) {
  if (!analysis?.levelMax || !strengthPercent) return { lift: 0, zoom: 1, tilt: 0 };
  const index = Math.min(analysis.levels.length - 1, Math.floor(time * analysis.rate));
  const strength = strengthPercent / 100 * analysis.levels[index] / analysis.levelMax;
  return { lift: -3.5 * strength, zoom: 1 + .24 * strength, tilt: 2.7 * strength * Math.sin(time * 2.4) };
}

const titles = titleEditor(() => { invalidateExport(); update(); }, {
  defaultWords: () => t('text.default'),
  fallbackLabel: () => t('text.fallback'),
  moveSuffix: () => t('text.moveSuffix')
});
function sound(time, source) {
  if (!source?.analysis?.levelMax) return 0;
  const { levels, rate, levelMax } = source.analysis;
  return levels[Math.min(levels.length - 1, Math.floor(time * rate))] / levelMax * gainAt(source.clip, time);
}

function updateMotion(time, source) {
  titles.preview(format, sound(time, source));
  if (!slots.image.current) {
    frame.style.removeProperty('--motion');
    return;
  }
  const strength = source ? Number(intensity.value) * gainAt(source.clip, time) : 0;
  const { lift, zoom, tilt } = motionAt(time, source?.analysis, strength);
  if (zoom === 1) frame.style.removeProperty('--motion');
  else frame.style.setProperty('--motion', `translateY(${lift.toFixed(2)}%) scale(${zoom.toFixed(4)}) rotate(${tilt.toFixed(2)}deg)`);
}

function playing(audio) {
  return Boolean(audio && !audio.paused && !audio.ended && !audio.error);
}

function syncVideo(force = false) {
  const source = slots.audio.current;
  const audio = source?.element;
  const backgroundVideo = slots.video.current?.kind === 'video' ? slots.video.current.element : null;
  const foregroundVideo = slots.image.current?.kind === 'video' ? slots.image.current.element : null;
  if (!backgroundVideo && !foregroundVideo) return;
  const active = playing(audio) && !waitingForAudio && !audio.seeking;
  const loop = (video, alwaysLoop) => {
    if (!video || !Number.isFinite(video.duration) || video.duration <= 0) return;
    // Foreground video always loops as a live overlay. When audio is playing,
    // both videos stay in phase with the audio timeline; when audio is paused
    // the foreground video keeps its own loop running.
    if (alwaysLoop && video.paused) video.play().catch(() => {});
    if (!active || !audio || !source?.clip) {
      if (!alwaysLoop) {
        if (!video.paused) video.pause();
        if (force) video.currentTime = 0;
      }
      return;
    }
    const position = Math.max(0, audio.currentTime - source.clip.start) % video.duration;
    const difference = Math.abs(position - video.currentTime);
    if ((force && difference > .025) || (!video.seeking && difference > .27)) {
      video.currentTime = position;
    }
    if (video.paused) video.play().catch(() => {});
  };
  loop(backgroundVideo, false);
  loop(foregroundVideo, true);
}

function update() {
  const source = slots.audio.current;
  const audio = source?.element;
  const hasAudio = Boolean(audio && !audio.error);
  const isPlaying = playing(audio);
  const clip = source?.clip;
  const duration = clip ? clip.end - clip.start : 0;
  const time = clip ? Math.max(clip.start, Math.min(audio.currentTime, clip.end)) : 0;
  const elapsed = time - (clip?.start ?? 0);
  const label = isPlaying ? t('play.pause') : t('play.play');
  if (play.getAttribute('aria-label') !== label) {
    play.setAttribute('aria-label', label);
    play.title = t('play.title', { label });
    icon.setAttribute('href', isPlaying ? '#pause' : '#triangle');
  }
  const hasVisual = Boolean(slots.video.current || slots.image.current || titles.visible());
  $('#frame-empty').hidden = hasVisual;
  const preparingMedia = source?.analyzing || Object.values(slots).some((slot) => slot.pending);
  exportButton.disabled = !hasAudio || !hasVisual || Boolean(exportRequest) || preparingMedia;
  play.disabled = restart.disabled = seek.disabled = loop.disabled = !hasAudio;
  seek.max = duration;
  seek.value = elapsed;
  const timeLabel = formatTime(elapsed);
  if (startTime.textContent !== timeLabel) startTime.textContent = timeLabel;
  const totalLabel = formatTime(duration);
  if (durationText.textContent !== totalLabel) durationText.textContent = totalLabel;
  if (seek.getAttribute('aria-valuetext') !== timeLabel) seek.setAttribute('aria-valuetext', timeLabel);
  if (hasAudio && !source.gain) audio.volume = gainAt(clip, time);
  paint(time, clip);
  updateMotion(time, source);
  if (isPlaying && !tick) {
    tick = requestAnimationFrame(() => {
      tick = 0;
      if (playing(source.element) && slots.audio.current === source) finishSelection(source);
      syncVideo();
      update();
    });
  }
  if (!isPlaying && tick) {
    cancelAnimationFrame(tick);
    tick = 0;
  }
}

function seekTo(position) {
  const source = slots.audio.current;
  if (!source || !Number.isFinite(position)) return;
  const { element: audio, clip } = source;
  audio.currentTime = Math.max(clip.start, Math.min(clip.end, clip.start + position));
  refreshGain(source);
  syncVideo(true);
  update();
}

function changeClip(clip, rewind) {
  const source = slots.audio.current;
  source.clip = clip;
  invalidateExport();
  if (rewind) {
    source.element.pause();
    seekTo(0);
  } else {
    refreshGain(source);
    update();
  }
}

function refreshGain(source) {
  if (source.gain) scheduleGain(source.gain, source.clip, Math.max(source.clip.start, source.element.currentTime));
}

function finishSelection({ element: audio, clip }) {
  if (audio.seeking || (!audio.ended && audio.currentTime < clip.end) || exportRequest) return;
  if (loop.getAttribute('aria-pressed') === 'true') {
    seekTo(0);
    if (audio.paused) togglePlayback();
  } else {
    audio.pause();
    if (audio.currentTime > clip.end) audio.currentTime = clip.end;
    syncVideo(true);
    update();
  }
}

async function togglePlayback() {
  const source = slots.audio.current;
  if (!source) return;
  const { element: audio, clip } = source;
  if (playing(audio)) {
    audio.pause();
    return;
  }
  try {
    if (audio.ended || audio.currentTime >= clip.end - .0005 || audio.currentTime < clip.start) seekTo(0);
    if (audioContext?.createMediaElementSource && !source.gain) {
      const gain = audioContext.createGain();
      source.inputNode = audioContext.createMediaElementSource(audio);
      source.inputNode.connect(gain).connect(audioContext.destination);
      source.gain = gain;
      audio.volume = 1;
    }
    if (source.gain) {
      if (audioContext.state !== 'running') await audioContext.resume();
      if (slots.audio.current !== source || exportRequest) return;
      refreshGain(source);
    }
    await audio.play();
    update();
  } catch (error) {
    if (slots.audio.current?.element === audio && error.name !== 'AbortError') {
      mediaError(slots.audio, t('error.playback'));
    }
  }
}

async function loadDemo() {
  demo.disabled = true;
  try {
    await Promise.all(Object.keys(slots).map((kind) => loadMedia(kind)));
  } finally {
    demo.disabled = Boolean(exportRequest);
  }
}

function setFormat(button) {
  invalidateExport();
  format = formats[button.dataset.format];
  update();
  frame.style.setProperty('--ratio', format.width / format.height);
  frame.setAttribute('aria-label', t('frame.label', { ratio: format.ratio }));
  for (const option of formatButtons) option.setAttribute('aria-pressed', String(option === button));
}

function exportMessage(message, error = false) {
  exportPanel.hidden = false;
  exportStatus.textContent = message;
  exportStatus.classList.toggle('is-error', error);
}

function clearDownload() {
  if (downloadUrl) URL.revokeObjectURL(downloadUrl);
  downloadUrl = undefined;
  download.hidden = true;
  download.removeAttribute('href');
}

function invalidateExport() {
  if (exportRequest || exportPanel.hidden) return;
  clearDownload();
  exportPanel.hidden = true;
}

async function startExport() {
  const source = slots.audio.current;
  const background = slots.video.current;
  const video = background?.kind === 'video' ? background : null;
  const backgroundImage = background?.kind === 'image' ? background.element : null;
  const foreground = slots.image.current;
  const foregroundVideo = foreground?.kind === 'video' ? foreground : null;
  const image = foreground?.kind === 'image' ? foreground.element : null;
  if (exportRequest || !source || (!foreground && !background && !titles.visible())) return;

  clearDownload();
  const mimeType = mp4Type();
  if (!mimeType && !(source.buffer && window.VideoEncoder)) {
    exportMessage(t('export.unsupported'), true);
    return;
  }

  const size = format;
  const level = Number(intensity.value);
  const clip = source.clip;
  const request = new AbortController();
  exportRequest = request;
  demo.disabled = true;
  editor.inert = true;
  source.element.pause();
  syncVideo();
  exportProgress.value = 0;
  exportProgress.hidden = false;
  cancelExport.hidden = false;
  exportMessage(t('export.progress', { ratio: size.ratio }));
  cancelExport.focus();
  update();

  const visibility = () => {
    if (document.hidden) request.abort(new DOMException('Page hidden', 'InvalidStateError'));
  };
  document.addEventListener('visibilitychange', visibility);
  try {
    const blob = await exportMp4({
      size,
      mimeType,
      audioUrl: source.url,
      audioBuffer: source.buffer,
      clip,
      videoUrl: video?.url,
      videoFile: video?.file,
      backgroundImage,
      image,
      foregroundVideoUrl: foregroundVideo?.url,
      drawTitles: (ctx, time) => titles.draw(ctx, size, sound(time, source)),
      motion: (time) => motionAt(time, source.analysis, level * gainAt(clip, time)),
      signal: request.signal,
      progress: (value) => { exportProgress.value = value; },
      onFinalize: () => exportMessage(t('export.finalizing')),
    });
    request.signal.throwIfAborted();
    const name = source.name.replace(/\.[^.]*$/, '').replace(/[<>:"/\\|?*]/g, '-').slice(0, 100);
    downloadUrl = URL.createObjectURL(blob);
    download.href = downloadUrl;
    download.download = `${name || 'BeatCanvas'}-${size.ratio.replace(':', 'x')}.mp4`;
    download.hidden = false;
    exportMessage(t('export.ready', {
      duration: formatTime(clip.end - clip.start), ratio: size.ratio, width: size.width, height: size.height
    }));
    download.focus();
  } catch (error) {
    if (request.signal.reason?.name === 'AbortError') exportMessage(t('export.cancelled'));
    else if (request.signal.reason?.name === 'InvalidStateError') {
      exportMessage(t('export.interrupted'), true);
    } else {
      exportMessage(t('export.failed'), true);
    }
  } finally {
    exportRequest = undefined;
    exportProgress.hidden = true;
    cancelExport.hidden = true;
    editor.inert = false;
    demo.disabled = false;
    document.removeEventListener('visibilitychange', visibility);
    update();
    if (download.hidden) exportButton.focus();
  }
}

function fullscreenState() {
  const open = document.fullscreenElement === stage || stage.classList.contains('full-view');
  exitFull.hidden = !open;
  if (open) exitFull.focus();
  else full.focus();
}

full.addEventListener('click', async () => {
  try {
    await stage.requestFullscreen();
  } catch {
    stage.classList.add('full-view');
    fullscreenState();
  }
});
exitFull.addEventListener('click', () => {
  if (document.fullscreenElement === stage) {
    document.exitFullscreen().catch(() => {});
  } else {
    stage.classList.remove('full-view');
    fullscreenState();
  }
});
document.addEventListener('fullscreenchange', fullscreenState);

for (const [kind, slot] of Object.entries(slots)) {
  slot.pick.addEventListener('click', () => slot.input.click());
  slot.remove.addEventListener('click', () => removeMedia(kind));
  slot.input.addEventListener('change', () => {
    const [file] = slot.input.files;
    if (file) loadMedia(kind, file);
    slot.input.value = '';
  });
  slot.card.addEventListener('dragenter', (event) => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    slot.dragDepth++;
    slot.card.classList.add('is-over');
  });
  slot.card.addEventListener('dragover', (event) => {
    if (!event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  });
  slot.card.addEventListener('dragleave', () => {
    slot.dragDepth = Math.max(0, slot.dragDepth - 1);
    if (!slot.dragDepth) slot.card.classList.remove('is-over');
  });
  slot.card.addEventListener('drop', (event) => {
    event.preventDefault();
    slot.dragDepth = 0;
    slot.card.classList.remove('is-over');
    const [file] = event.dataTransfer.files;
    if (file) loadMedia(kind, file);
  });
}
for (const eventName of ['dragover', 'drop']) {
  window.addEventListener(eventName, (event) => {
    if (event.dataTransfer.types.includes('Files')) event.preventDefault();
  });
}
play.addEventListener('click', togglePlayback);
restart.addEventListener('click', () => seekTo(0));
loop.addEventListener('click', () => {
  loop.setAttribute('aria-pressed', String(loop.getAttribute('aria-pressed') !== 'true'));
});
seek.addEventListener('input', () => seekTo(seek.valueAsNumber));
seek.addEventListener('keydown', (event) => {
  const offsets = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 };
  if (!Object.hasOwn(offsets, event.key)) return;
  event.preventDefault();
  seekTo(seek.valueAsNumber + offsets[event.key]);
});
intensity.addEventListener('input', () => {
  invalidateExport();
  const percent = `${intensity.value}%`;
  intensityText.textContent = percent;
  intensity.style.setProperty('--fill', percent);
  intensity.setAttribute('aria-valuetext', percent);
  update();
});
demo.addEventListener('click', loadDemo);
for (const button of formatButtons) button.addEventListener('click', () => setFormat(button));
exportButton.addEventListener('click', startExport);
cancelExport.addEventListener('click', () => exportRequest?.abort());
window.addEventListener('pagehide', (event) => {
  if (!event.persisted) clearDownload();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && stage.classList.contains('full-view')) exitFull.click();
  if (exportRequest) return;
  if (event.code !== 'Space' || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.target.closest('input, button, textarea, select, a, [contenteditable]') || play.disabled) return;
  event.preventDefault();
  togglePlayback();
});
new ResizeObserver(([entry]) => {
  const { width, height } = entry.contentRect;
  const scale = Math.min(devicePixelRatio || 1, 3);
  dimensions = { width, height, scale };
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  rebuildWave();
  update();
}).observe(canvas);

function currentTheme() {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function applyTheme(theme, persist = true) {
  const next = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  if (persist) {
    try { localStorage.setItem('beatcanvas-theme', next); } catch (e) {}
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = next === 'light' ? '#f4f6ec' : '#101015';
  readPalette();
  rebuildWave();
  update();
}

function refreshLanguage() {
  frame.setAttribute('aria-label', t('frame.label', { ratio: format.ratio }));
  titles.setTexts({
    defaultWords: () => t('text.default'),
    fallbackLabel: () => t('text.fallback'),
    moveSuffix: () => t('text.moveSuffix')
  });
  play.removeAttribute('aria-label');
  rebuildWave();
  update();
}

themeToggle?.addEventListener('click', () => {
  applyTheme(currentTheme() === 'light' ? 'dark' : 'light');
});
window.addEventListener('languagechange', refreshLanguage);

intensity.setAttribute('aria-valuetext', '35%');
initI18n();
applyTheme(currentTheme(), false);
refreshLanguage();
loadDemo();
