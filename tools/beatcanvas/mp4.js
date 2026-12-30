import { scheduleGain } from './clip.js';

const mp4Types = [
  'video/mp4;codecs=avc1.420028,mp4a.40.2',
  'video/mp4;codecs=avc1,mp4a.40.2',
  'video/mp4;codecs=avc1.420028,opus',
  'video/mp4',
];

export function mp4Type() {
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return undefined;
  return mp4Types.find((type) => MediaRecorder.isTypeSupported(type));
}

function load(element, url, signal, eventName, position = 0) {
  return new Promise((resolve, reject) => {
    const listeners = new AbortController();
    const { signal: local } = listeners;
    const done = (error) => {
      listeners.abort();
      clearTimeout(timeout);
      if (error) reject(error);
      else resolve();
    };
    const timeout = setTimeout(() => done(new Error('Media did not load')), 12_000);
    element.addEventListener(eventName, () => done(), { signal: local });
    element.addEventListener('error', () => done(new Error('Media is unavailable')), { signal: local });
    signal.addEventListener('abort', () => done(signal.reason), { signal: local });
    if (signal.aborted) done(signal.reason);
    else if (eventName === 'seeked') element.currentTime = position;
    else element.src = url;
  });
}

function place(context, source, sourceWidth, sourceHeight, width, height, fit) {
  const scale = fit(width / sourceWidth, height / sourceHeight);
  const targetWidth = sourceWidth * scale;
  const targetHeight = sourceHeight * scale;
  context.drawImage(source, -targetWidth / 2, -targetHeight / 2, targetWidth, targetHeight);
}

function draw(context, { width, height }, video, image, motion, backgroundImage) {
  context.fillStyle = '#242033';
  context.fillRect(0, 0, width, height);
  if (video && (video.readyState === undefined || video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA)) {
    context.save();
    context.translate(width / 2, height / 2);
    place(context, video, video.videoWidth ?? video.width, video.videoHeight ?? video.height, width, height, Math.max);
    context.restore();
  } else if (backgroundImage && backgroundImage.complete !== false && backgroundImage.naturalWidth) {
    context.save();
    context.translate(width / 2, height / 2);
    place(context, backgroundImage, backgroundImage.naturalWidth, backgroundImage.naturalHeight, width, height, Math.max);
    context.restore();
  }
  if (image) {
    const imageHeight = height * .78;
    const { lift, zoom, tilt } = motion;
    const sourceWidth = image.videoWidth ?? image.naturalWidth ?? image.width;
    const sourceHeight = image.videoHeight ?? image.naturalHeight ?? image.height;
    if (sourceWidth && sourceHeight) {
      context.save();
      context.translate(width / 2, height / 2 + lift * imageHeight / 100);
      context.scale(zoom, zoom);
      context.rotate(tilt * Math.PI / 180);
      place(context, image, sourceWidth, sourceHeight, width * .76, imageHeight, Math.min);
      context.restore();
    }
  }
}

function record({ recorder, audio, node, gain, clip, video, foregroundVideo, paint, signal, progress }) {
  const duration = clip.end - clip.start;
  const chunks = [];
  const listeners = new AbortController();
  const { signal: local } = listeners;
  let animation;
  let completed = false;

  return new Promise((resolve, reject) => {
    const fail = () => reject(new Error('MP4 recording failed'));
    recorder.addEventListener('dataavailable', ({ data }) => {
      if (data.size) chunks.push(data);
    }, { signal: local });
    recorder.addEventListener('error', fail, { signal: local });
    recorder.addEventListener('stop', () => {
      if (completed && chunks.length) resolve(new Blob(chunks, { type: 'video/mp4' }));
      else fail();
    }, { signal: local });
    audio?.addEventListener('error', fail, { signal: local });
    video?.addEventListener('error', fail, { signal: local });
    foregroundVideo?.addEventListener('error', fail, { signal: local });
    signal.addEventListener('abort', () => reject(signal.reason), { signal: local });
    const finish = () => {
      if (completed) return;
      completed = true;
      progress(1);
      if (recorder.state !== 'inactive') recorder.stop();
    };
    (audio ?? node).addEventListener('ended', finish, { once: true, signal: local });
    signal.throwIfAborted();
    paint(clip.start);
    recorder.start(1000);
    const started = gain.context.currentTime;
    scheduleGain(gain, clip, clip.start, started);
    if (audio) {
      audio.addEventListener('playing', () => {
        scheduleGain(gain, clip, Math.max(clip.start, audio.currentTime));
        video?.play().catch(fail);
        foregroundVideo?.play().catch(fail);
      }, { signal: local });
      audio.play().catch(fail);
    } else {
      node.start(started, clip.start, duration);
      video?.play().catch(fail);
      foregroundVideo?.play().catch(fail);
    }

    const syncLoop = (element, elapsed) => {
      if (!element || element.seeking || !Number.isFinite(element.duration) || element.duration <= 0) return;
      const position = elapsed % element.duration;
      const difference = Math.abs(position - element.currentTime);
      if (Math.min(difference, element.duration - difference) > .19) element.currentTime = position;
    };
    const interval = 1000 / 30;
    let next = performance.now();
    const step = (now) => {
      if (completed) return;
      const elapsed = audio ? Math.max(0, audio.currentTime - clip.start) : gain.context.currentTime - started;
      if (elapsed >= duration) return finish();
      if (now >= next) {
        syncLoop(video, elapsed);
        syncLoop(foregroundVideo, elapsed);
        paint(clip.start + elapsed);
        progress(elapsed / duration);
        next = now - (now - next) % interval + interval;
      }
      animation = requestAnimationFrame(step);
    };
    animation = requestAnimationFrame(step);
  }).finally(() => {
    listeners.abort();
    cancelAnimationFrame(animation);
    if (recorder.state !== 'inactive') recorder.stop();
  });
}

export async function exportMp4({ size, mimeType, audioUrl, audioBuffer, clip, videoUrl, videoFile, backgroundImage, image, foregroundVideoUrl, motion, drawTitles, signal, progress, onFinalize }) {
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const painter = canvas.getContext('2d', { alpha: false });
  const paint = (time, frame, foregroundFrame) => {
    draw(painter, size, frame, foregroundFrame ?? image, motion(time), backgroundImage);
    drawTitles(painter, time);
  };
  const { renderMp4, finalizeMp4 } = await import('./vendor/finalize-mp4.js?v=4');
  signal.throwIfAborted();
  // The offline renderer can decode the background video into frames; the
  // realtime recorder path is used when a looping foreground video is present
  // so its frames stay in sync with the audio timeline.
  if (audioBuffer && window.VideoEncoder && clip.end < audioBuffer.duration + .1 && !foregroundVideoUrl) {
    try {
      const rendered = await renderMp4({
        canvas, paint, audioBuffer, clip, videoUrl, videoFile, signal,
        progress: value => progress(value * .99),
      });
      if (rendered) return rendered;
    } catch (error) {
      signal.throwIfAborted();
      if (!mimeType) throw error;
      progress(0);
    }
  }
  signal.throwIfAborted();
  if (!mimeType) throw new Error('No supported encoder');
  const recorded = await recordMp4({
    canvas, mimeType, audioUrl, audioBuffer, clip, videoUrl, foregroundVideoUrl, paint, signal,
    progress: value => progress(value * .9),
  });
  onFinalize();
  return finalizeMp4(recorded, signal, value => progress(.9 + value * .1));
}

async function recordMp4({ canvas, mimeType, audioUrl, audioBuffer, clip, videoUrl, foregroundVideoUrl, paint, signal, progress }) {
  // Prefer the already decoded samples. Retain native playback for formats
  // the browser can play but its Web Audio decoder cannot read.
  const audio = audioBuffer && clip.end <= audioBuffer.duration + .02 ? null : new Audio();
  if (audio) audio.preload = 'auto';
  const video = videoUrl ? document.createElement('video') : null;
  const foregroundVideo = foregroundVideoUrl ? document.createElement('video') : null;
  const AudioGraph = window.AudioContext || window.webkitAudioContext;
  const context = new AudioGraph();
  let stream;

  try {
    const resumed = context.resume();
    const audioReady = audio && load(audio, audioUrl, signal, 'loadeddata');
    let videoReady;
    if (video) {
      video.preload = 'auto';
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      videoReady = load(video, videoUrl, signal, 'loadeddata');
    }
    let foregroundReady;
    if (foregroundVideo) {
      foregroundVideo.preload = 'auto';
      foregroundVideo.muted = true;
      foregroundVideo.loop = true;
      foregroundVideo.playsInline = true;
      foregroundReady = load(foregroundVideo, foregroundVideoUrl, signal, 'loadeddata');
    }
    await Promise.all([resumed, audioReady, videoReady, foregroundReady]);
    if (audio && clip.start) await load(audio, audioUrl, signal, 'seeked', clip.start);
    signal.throwIfAborted();

    const destination = context.createMediaStreamDestination();
    const node = audio ? context.createMediaElementSource(audio) : context.createBufferSource();
    if (!audio) node.buffer = audioBuffer;
    const gain = context.createGain();
    node.connect(gain).connect(destination);
    stream = canvas.captureStream(30);
    for (const track of destination.stream.getAudioTracks()) stream.addTrack(track);
    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 8_000_000,
      audioBitsPerSecond: 160_000,
    });
    return await record({ recorder, audio, node, gain, clip, video, foregroundVideo, paint: time => paint(time, video, foregroundVideo), signal, progress });
  } finally {
    stream?.getTracks().forEach((track) => track.stop());
    for (const element of [audio, video, foregroundVideo]) {
      if (!element) continue;
      element.pause();
      element.removeAttribute('src');
      element.load();
    }
    await context.close();
  }
}
