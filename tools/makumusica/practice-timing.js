const maximumOffset = 0.12;
const minimumAttackGap = 0.085;
const ambientSeconds = 0.1;

export function createTimingFeedback(sampleRate, startedAt) {
  const blockSize = Math.max(1, Math.round(sampleRate * 0.005));
  const firstFrame = Math.ceil(startedAt * sampleRate / blockSize) * blockSize;
  const beats = [];
  let onsets = [];
  let nextFrame = firstFrame;
  let noise = 0.003;
  let previous = 0;
  let quietBlocks = 0;
  let armed = false;
  let lastOnset = -Infinity;
  let count = 0;
  let totalOffset = 0;
  let totalError = 0;

  function measureBlock(rms, time) {
    const measuringAmbient = time < startedAt + ambientSeconds;
    if (measuringAmbient || rms < Math.max(0.008, noise * 1.8)) {
      noise += (rms - noise) * 0.12;
      quietBlocks += 1;
      if (!measuringAmbient && quietBlocks >= 2) armed = true;
    } else {
      quietBlocks = 0;
      const rising = rms >= previous * 1.65 + 0.003;
      const audible = rms >= Math.max(0.014, noise * 3.5);
      if (armed && rising && audible && time - lastOnset >= minimumAttackGap) {
        onsets.push(time);
        lastOnset = time;
        armed = false;
      }
    }
    previous = rms;
  }

  function finishBeats(observedUntil) {
    while (beats.length && beats[0].time + beats[0].window <= observedUntil) {
      const beat = beats.shift();
      let closest;
      for (const time of onsets) {
        const offset = time - beat.time;
        if (Math.abs(offset) <= beat.window && (closest === undefined || Math.abs(offset) < Math.abs(closest))) {
          closest = offset;
        }
      }
      if (closest === undefined) continue;
      count += 1;
      totalOffset += closest;
      totalError += Math.abs(closest);
    }
    onsets = onsets.filter(time => time >= observedUntil - maximumOffset * 2);
  }

  return {
    scheduleBeat(time, period) {
      beats.push({time, window: Math.min(maximumOffset, period * 0.33)});
    },
    read(samples, endTime) {
      const endFrame = Math.round(endTime * sampleRate);
      const startFrame = endFrame - samples.length;
      const availableFrame = Math.ceil(startFrame / blockSize) * blockSize;
      if (availableFrame > nextFrame) {
        nextFrame = availableFrame;
        quietBlocks = 0;
        armed = false;
      }
      for (; nextFrame + blockSize <= endFrame; nextFrame += blockSize) {
        const start = nextFrame - startFrame;
        let squared = 0;
        for (let index = start; index < start + blockSize; index += 1) squared += samples[index] ** 2;
        measureBlock(Math.sqrt(squared / blockSize), (nextFrame + blockSize / 2) / sampleRate);
      }
      finishBeats(nextFrame / sampleRate);
      return {count, meanOffsetMs: count ? totalOffset * 1000 / count : 0, meanErrorMs: count ? totalError * 1000 / count : 0};
    },
  };
}
