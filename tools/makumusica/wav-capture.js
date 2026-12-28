export const maxWavDataBytes = 128 * 1024 * 1024;

const bytesPerSample = 2;
const headerBytes = 44;
const workletName = 'maku-wav-capture';
const workletLoads = new WeakMap();

function loadWorklet(context) {
  let load = workletLoads.get(context);
  if (!load) {
    load = context.audioWorklet.addModule(new URL('./wav-capture-worklet.js', import.meta.url).href)
      .catch(error => {
        workletLoads.delete(context);
        throw error;
      });
    workletLoads.set(context, load);
  }
  return load;
}

function wavHeader(sampleRate, pcmBytes) {
  const header = new DataView(new ArrayBuffer(headerBytes));
  header.setUint32(0, 0x52494646); // RIFF
  header.setUint32(4, headerBytes - 8 + pcmBytes, true);
  header.setUint32(8, 0x57415645); // WAVE
  header.setUint32(12, 0x666d7420); // fmt (including the trailing space)
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true); // PCM
  header.setUint16(22, 1, true); // Mono
  header.setUint32(24, sampleRate, true);
  header.setUint32(28, sampleRate * bytesPerSample, true);
  header.setUint16(32, bytesPerSample, true);
  header.setUint16(34, 16, true);
  header.setUint32(36, 0x64617461); // data
  header.setUint32(40, pcmBytes, true);
  return header.buffer;
}

export async function createWavCapture({ context, source, onLimit, onError }) {
  if (!context.audioWorklet || typeof AudioWorkletNode !== 'function') {
    throw new Error('WAV recording is unavailable in this browser.');
  }
  await loadWorklet(context);
  const node = new AudioWorkletNode(context, workletName, {
    channelCount: 1,
    channelCountMode: 'explicit',
    channelInterpretation: 'speakers',
    outputChannelCount: [1],
    processorOptions: { maxFrames: maxWavDataBytes / bytesPerSample },
  });

  const chunks = [];
  const peakChunks = [];
  let pcmBytes = 0;
  let peakCount = 0;
  let sourceConnected = false;
  let outputConnected = false;
  let disposed = false;
  let started = false;
  let failure;
  let stopPromise;
  let resolveStop;
  let rejectStop;
  let stopTimeout;

  function closeNode() {
    if (disposed) return;
    disposed = true;
    clearTimeout(stopTimeout);
    node.port.onmessage = null;
    node.port.onmessageerror = null;
    node.onprocessorerror = null;
    node.port.close();
    if (sourceConnected) {
      try {
        source.disconnect(node);
      } catch (error) {
        if (error.name !== 'InvalidAccessError') throw error;
      }
    }
    if (outputConnected) node.disconnect();
  }

  function discardAudio() {
    chunks.length = 0;
    peakChunks.length = 0;
  }

  function fail(error) {
    if (disposed) return;
    failure = error;
    closeNode();
    discardAudio();
    rejectStop?.(error);
    onError?.(error);
  }

  function finish() {
    closeNode();
    try {
      const peaks = new Float32Array(peakCount);
      let offset = 0;
      for (const chunk of peakChunks) {
        peaks.set(chunk, offset);
        offset += chunk.length;
      }
      const sampleRate = Math.round(context.sampleRate);
      const blob = new Blob([wavHeader(sampleRate, pcmBytes), ...chunks], { type: 'audio/wav' });
      resolveStop({ blob, duration: pcmBytes / bytesPerSample / sampleRate, peaks });
    } catch (error) {
      rejectStop(error);
    } finally {
      discardAudio();
    }
  }

  node.onprocessorerror = () => fail(new Error('The WAV audio processor stopped unexpectedly.'));
  node.port.onmessageerror = () => fail(new Error('The browser could not read the captured WAV audio.'));
  node.port.onmessage = ({ data }) => {
    if (disposed || !started) return;
    if (data.type === 'chunk') {
      pcmBytes += data.pcm.byteLength;
      if (pcmBytes > maxWavDataBytes) {
        fail(new Error('The WAV recording exceeded the available space.'));
        return;
      }
      chunks.push(data.pcm);
      peakChunks.push(data.peaks);
      peakCount += data.peaks.length;
    } else if (data.type === 'limit') {
      onLimit?.();
    } else if (data.type === 'stopped' && stopPromise) {
      finish();
    }
  };

  return {
    start() {
      if (disposed || started) throw new Error('This WAV recorder cannot start again.');
      try {
        source.connect(node);
        sourceConnected = true;
        // Keep the graph rendering. The processor leaves this output silent.
        node.connect(context.destination);
        outputConnected = true;
        started = true;
        node.port.postMessage({ type: 'start' });
      } catch (error) {
        closeNode();
        discardAudio();
        throw error;
      }
    },
    stop() {
      if (stopPromise) return stopPromise;
      if (failure) return Promise.reject(failure);
      if (disposed || !started) return Promise.reject(new Error('There is no active WAV recording.'));
      stopPromise = new Promise((resolve, reject) => {
        resolveStop = resolve;
        rejectStop = reject;
      });
      stopTimeout = setTimeout(() => fail(new Error('The browser did not finish the WAV recording.')), 3000);
      try {
        node.port.postMessage({ type: 'stop' });
      } catch (error) {
        fail(error);
      }
      return stopPromise;
    },
    destroy() {
      if (disposed) return;
      closeNode();
      discardAudio();
      rejectStop?.(new DOMException('WAV recording cancelled.', 'AbortError'));
    },
  };
}
