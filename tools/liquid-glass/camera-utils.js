// camera-utils.js
// Aspect ratio presets and helpers. Each preset is a normalised
// {w, h} pair; the actual pixel resolution is computed at runtime
// from the camera's native size, capped to a max edge so we don't
// blow up memory on phones.

export const ASPECT_RATIOS = [
  { id: "16:9",  w: 16, h: 9,  label: "16:9"  },
  { id: "9:16",  w: 9,  h: 16, label: "9:16"  },
  { id: "1:1",   w: 1,  h: 1,  label: "1:1"   },
  { id: "4:5",   w: 4,  h: 5,  label: "4:5"   },
  { id: "4:3",   w: 4,  h: 3,  label: "4:3"   },
];

const MAX_EDGE = 1920; // longest side — enough for TikTok-spec 1080×1920 recording

/**
 * Pick a pixel width/height for the given aspect ratio, capped at
 * MAX_EDGE on the longest side. Returns even integers (MediaRecorder
 * prefers even dimensions).
 */
export function sizeForAspect(aspect, nativeW, nativeH) {
  const a = ASPECT_RATIOS.find((r) => r.id === aspect) || ASPECT_RATIOS[0];
  let w, h;
  if (a.w >= a.h) {
    w = MAX_EDGE;
    h = Math.round((w * a.h) / a.w);
  } else {
    h = MAX_EDGE;
    w = Math.round((h * a.w) / a.h);
  }
  // prefer the camera's native size when it's smaller (saves memory)
  if (nativeW && nativeH) {
    const nativeMax = Math.max(nativeW, nativeH);
    if (nativeMax < MAX_EDGE) {
      if (a.w >= a.h) {
        w = nativeW;
        h = Math.round((w * a.h) / a.w);
      } else {
        h = nativeH;
        w = Math.round((h * a.w) / a.h);
      }
    }
  }
  // even-only
  w = w % 2 === 0 ? w : w - 1;
  h = h % 2 === 0 ? h : h - 1;
  return { width: w, height: h };
}

/**
 * Build a getUserMedia constraints object for the requested facing
 * mode. We always request audio too (recorder decides whether to mux).
 */
export function cameraConstraints(facingMode, width, height, wantAudio = true) {
  const video = {
    facingMode,
    width:  { ideal: width  },
    height: { ideal: height },
  };
  return {
    video,
    audio: wantAudio
      ? { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
      : false,
  };
}

/**
 * Photo capture: take a still from the WebGL canvas and return a
 * Blob (image/png). Caller is responsible for downloading / sharing.
 */
export async function snapshotCanvas(canvas, type = "image/png", quality) {
  return new Promise((resolve, reject) => {
    try {
      if (typeof quality === "number" && "toBlob" in canvas) {
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob returned null"))), type, quality);
      } else {
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob returned null"))), type);
      }
    } catch (e) { reject(e); }
  });
}

/**
 * Try to share a file via the Web Share API. Falls back to a normal
 * download if the API isn't available or the user dismisses it.
 * Returns "shared" | "downloaded" | "failed".
 */
export async function shareOrDownload(blob, filename, title = "Liquid Glass") {
  // Web Share API with file support (iOS Safari + Android Chrome)
  if (navigator.canShare && navigator.canShare({ files: [new File([blob], filename, { type: blob.type })] })) {
    try {
      await navigator.share({
        files: [new File([blob], filename, { type: blob.type })],
        title,
      });
      return "shared";
    } catch (e) {
      if (e && e.name === "AbortError") return "cancelled";
      // fall through to download
    }
  }
  // Plain download fallback
  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return "downloaded";
  } catch (e) {
    return "failed";
  }
}
