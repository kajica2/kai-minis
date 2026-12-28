// Clip boundaries and the analysis use source seconds. The video starts at zero.
export function fullClip(duration) {
  return { duration, start: 0, end: duration, fadeIn: 0, fadeOut: 0 };
}

export function bounds(clip, edge) {
  const minimum = Math.min(0.1, clip.duration);
  return edge === 'start'
    ? [0, clip.end - minimum]
    : [clip.start + minimum, clip.duration];
}

export function fadeLimit(clip) {
  return Math.min(10, Math.floor((clip.end - clip.start) * 10 + 1e-8) / 10);
}

export function trim(clip, edge, seconds) {
  const [min, max] = bounds(clip, edge);
  const time = Math.round(seconds * 100) / 100;
  const next = { ...clip, [edge]: Math.max(min, Math.min(max, time)) };
  // Keep the exact file boundary when the time field rounds down.
  if (edge === 'end' && seconds >= clip.duration - 0.005) next.end = clip.duration;
  const limit = fadeLimit(next);
  next.fadeIn = Math.min(clip.fadeIn, limit);
  next.fadeOut = Math.min(clip.fadeOut, limit);
  return next;
}

export function parseTime(text) {
  const match = /^(?:(\d+):([0-5]?\d)|(\d+))(?:[.,](\d+))?$/.exec(text.trim());
  if (!match) return NaN;
  return Number(match[1] || 0) * 60 + Number(match[2] || match[3]) + Number('0.' + (match[4] || '0'));
}

export function formatTime(seconds, precision = 1) {
  const units = 10 ** precision;
  const ticks = Math.round(seconds * units);
  const minutes = String(Math.floor(ticks / (60 * units))).padStart(2, '0');
  const rest = String(Math.floor(ticks / units) % 60).padStart(2, '0');
  const fraction = String(ticks % units).padStart(precision, '0');
  return `${minutes}:${rest}.${fraction}`;
}

export function gainAt({ start, end, fadeIn, fadeOut }, time) {
  if (time < start || time > end) return 0;
  return Math.min(1, fadeIn ? (time - start) / fadeIn : 1, fadeOut ? (end - time) / fadeOut : 1);
}

// Copy one block without altering the decoded track. Use the offset within
// the selection so a fade continues seamlessly across encoder blocks.
export function copyClipAudio(buffer, segment, clip, offset) {
  const { sampleRate, numberOfChannels } = buffer;
  const first = Math.round(clip.start * sampleRate) + offset;
  for (let ch = 0; ch < numberOfChannels; ch++) {
    const out = segment.getChannelData(ch);
    out.set(buffer.getChannelData(ch).subarray(first, first + out.length));
    if (clip.fadeIn || clip.fadeOut) {
      for (let i = 0; i < out.length; i++) out[i] *= gainAt(clip, clip.start + (offset + i) / sampleRate);
    }
  }
}

// When both fades overlap on a short selection, meet at their intersection.
export function fadePoints({ start, end, fadeIn, fadeOut }) {
  const peak = Math.min(1, (end - start) / (fadeIn + fadeOut));
  const riseEnd = start + peak * fadeIn;
  const fallStart = peak < 1 ? riseEnd : end - fadeOut;
  return { riseEnd, fallStart, peak };
}

// Use the audio clock for the ramps and cutoff, independent of animation frames.
export function scheduleGain(node, clip, time, now = node.context.currentTime) {
  const gain = node.gain;
  gain.cancelScheduledValues(now);
  gain.setValueAtTime(time >= clip.end ? 0 : gainAt(clip, time), now);
  if (time >= clip.end) return;
  const { riseEnd, fallStart, peak } = fadePoints(clip);
  if (time < riseEnd) gain.linearRampToValueAtTime(peak, now + (riseEnd - time));
  if (time < fallStart && fallStart > riseEnd) gain.setValueAtTime(1, now + (fallStart - time));
  const stop = now + (clip.end - time);
  if (clip.fadeOut) gain.linearRampToValueAtTime(0, stop);
  else gain.setValueAtTime(0, stop);
}
