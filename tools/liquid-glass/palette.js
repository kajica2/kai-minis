// palette.js  —  Extract a 5-color palette from a WebGL canvas frame
// using simple k-means clustering on a downscaled pixel grid.

/**
 * Downscale the current WebGL canvas to a small pixel grid, then
 * run k-means with k=5 and return the cluster centroids sorted by
 * frequency (most-dominant first).
 *
 * @param {HTMLCanvasElement|OffscreenCanvas} source
 * @param {number} k number of colors (default 5)
 * @param {number} sampleSize downscale target (default 48px on longest side)
 * @returns {Array<{r:number,g:number,b:number,weight:number,hex:string}>}
 */
export function extractPalette(source, k = 5, sampleSize = 48) {
  if (!source || !source.width || !source.height) return [];

  // 1) Draw the source canvas into a small 2D scratch canvas
  const scale = Math.min(1, sampleSize / Math.max(source.width, source.height));
  const w = Math.max(1, Math.round(source.width * scale));
  const h = Math.max(1, Math.round(source.height * scale));
  const scratch = document.createElement("canvas");
  scratch.width = w;
  scratch.height = h;
  const ctx = scratch.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];
  ctx.drawImage(source, 0, 0, w, h);

  // 2) Read pixels
  const { data } = ctx.getImageData(0, 0, w, h);
  const pixels = [];
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 128) continue; // skip transparent
    pixels.push([data[i], data[i + 1], data[i + 2]]);
  }
  if (pixels.length === 0) return [];

  // 3) k-means with k-means++ seeding + max 12 iterations
  return kmeans(pixels, k, 12);
}

function kmeans(pixels, k, maxIter) {
  // k-means++ init — pick first center random, rest weighted by distance
  const centers = [];
  centers.push(pixels[Math.floor(Math.random() * pixels.length)].slice());
  while (centers.length < k) {
    const dists = pixels.map(p => {
      let min = Infinity;
      for (const c of centers) {
        const d = sqDist(p, c);
        if (d < min) min = d;
      }
      return min;
    });
    const total = dists.reduce((a, b) => a + b, 0);
    if (total === 0) {
      // all pixels identical — pad with the same color
      centers.push(pixels[0].slice());
      continue;
    }
    let pick = Math.random() * total;
    let chosen = pixels[0];
    for (let i = 0; i < pixels.length; i++) {
      pick -= dists[i];
      if (pick <= 0) { chosen = pixels[i]; break; }
    }
    centers.push(chosen.slice());
  }

  // Lloyd's iterations
  let assignments = new Array(pixels.length).fill(0);
  for (let iter = 0; iter < maxIter; iter++) {
    let changed = false;
    // assign
    for (let i = 0; i < pixels.length; i++) {
      let best = 0;
      let bestD = Infinity;
      for (let c = 0; c < k; c++) {
        const d = sqDist(pixels[i], centers[c]);
        if (d < bestD) { bestD = d; best = c; }
      }
      if (assignments[i] !== best) { assignments[i] = best; changed = true; }
    }
    if (!changed && iter > 0) break;
    // recompute
    const sums = Array.from({ length: k }, () => [0, 0, 0, 0]);
    for (let i = 0; i < pixels.length; i++) {
      const c = assignments[i];
      sums[c][0] += pixels[i][0];
      sums[c][1] += pixels[i][1];
      sums[c][2] += pixels[i][2];
      sums[c][3] += 1;
    }
    for (let c = 0; c < k; c++) {
      if (sums[c][3] === 0) continue; // keep old center if empty
      centers[c] = [
        sums[c][0] / sums[c][3],
        sums[c][1] / sums[c][3],
        sums[c][2] / sums[c][3],
      ];
    }
  }

  // 4) Count cluster sizes and sort by weight (descending)
  const counts = new Array(k).fill(0);
  for (const a of assignments) counts[a]++;
  const total = pixels.length;
  const result = centers.map((c, i) => {
    const [r, g, b] = c.map(v => Math.round(v));
    return {
      r, g, b,
      weight: counts[i] / total,
      hex: rgbToHex(r, g, b),
    };
  });
  result.sort((a, b) => b.weight - a.weight);
  return result;
}

function sqDist(a, b) {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const dbb = a[2] - b[2];
  return dr * dr + dg * dg + dbb * dbb;
}

export function rgbToHex(r, g, b) {
  const h = (n) => n.toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

/** Pick black or white as the best foreground for a given bg color. */
export function readableTextColor({ r, g, b }) {
  // sRGB luminance
  const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return L > 140 ? "#0a0a0a" : "#ffffff";
}

/** Build a complementary tinted CSS variable set from a palette. */
export function paletteToAccentVars(palette) {
  if (!palette || palette.length === 0) return {};
  const top = palette[0];
  const fg = readableTextColor(top);
  // Mix toward white to soften for backgrounds
  const softBg = blend(top, { r: 255, g: 255, b: 255 }, 0.85);
  return {
    "--accent": top.hex,
    "--accent-fg": fg,
    "--accent-soft": softBg.hex,
  };
}

function blend(a, b, t) {
  return {
    r: Math.round(a.r * (1 - t) + b.r * t),
    g: Math.round(a.g * (1 - t) + b.g * t),
    b: Math.round(a.b * (1 - t) + b.b * t),
  };
}
