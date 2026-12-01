/**
 * Perceptual Hashing (pHash) using a 32x32 2D Discrete Cosine Transform (DCT-II).
 * Extracts the top-left 8x8 low-frequency DCT coefficients, computes the median
 * of the 63 AC coefficients (excluding DC at [0,0]), and encodes a 64-bit hash.
 */

const DCT_SIZE = 32;
const HASH_SIZE = 8;

// Precompute 32x32 DCT-II cosine matrix and normalization factors
const COS_TABLE = (() => {
  const table = new Float64Array(DCT_SIZE * DCT_SIZE);
  for (let u = 0; u < DCT_SIZE; u++) {
    for (let x = 0; x < DCT_SIZE; x++) {
      table[u * DCT_SIZE + x] = Math.cos(((2 * x + 1) * u * Math.PI) / (2 * DCT_SIZE));
    }
  }
  return table;
})();

const ALPHA = (() => {
  const alpha = new Float64Array(DCT_SIZE);
  alpha[0] = Math.sqrt(1 / DCT_SIZE);
  for (let u = 1; u < DCT_SIZE; u++) {
    alpha[u] = Math.sqrt(2 / DCT_SIZE);
  }
  return alpha;
})();

/**
 * Converts a 32x32 RGBA pixel array to a 32x32 luminance grayscale array.
 * Handles transparent pixels by compositing against white (255).
 *
 * @param {Uint8ClampedArray|Uint8Array} rgba
 * @returns {Float64Array}
 */
export function rgbaToGrayscale(rgba, pixelCount) {
  const gray = new Float64Array(pixelCount);
  for (let i = 0; i < pixelCount; i++) {
    const idx = i * 4;
    const a = rgba[idx + 3] / 255;
    const r = rgba[idx] * a + 255 * (1 - a);
    const g = rgba[idx + 1] * a + 255 * (1 - a);
    const b = rgba[idx + 2] * a + 255 * (1 - a);
    gray[i] = 0.299 * r + 0.587 * g + 0.114 * b;
  }
  return gray;
}

/**
 * Separable 2D DCT-II for a 32x32 matrix.
 *
 * @param {Float64Array} matrix 32x32 grayscale values
 * @returns {Float64Array} 32x32 DCT coefficients
 */
export function compute2DDCT(matrix) {
  const temp = new Float64Array(DCT_SIZE * DCT_SIZE);
  const dct = new Float64Array(DCT_SIZE * DCT_SIZE);

  // 1D DCT on rows
  for (let y = 0; y < DCT_SIZE; y++) {
    const rowOffset = y * DCT_SIZE;
    for (let u = 0; u < DCT_SIZE; u++) {
      let sum = 0;
      const cosOffset = u * DCT_SIZE;
      for (let x = 0; x < DCT_SIZE; x++) {
        sum += matrix[rowOffset + x] * COS_TABLE[cosOffset + x];
      }
      temp[rowOffset + u] = ALPHA[u] * sum;
    }
  }

  // 1D DCT on columns (only need top-left 8x8, but computing 8 columns is even faster)
  for (let u = 0; u < HASH_SIZE; u++) {
    for (let v = 0; v < HASH_SIZE; v++) {
      let sum = 0;
      const cosOffset = v * DCT_SIZE;
      for (let y = 0; y < DCT_SIZE; y++) {
        sum += temp[y * DCT_SIZE + u] * COS_TABLE[cosOffset + y];
      }
      dct[v * HASH_SIZE + u] = ALPHA[v] * sum;
    }
  }

  return dct;
}

/**
 * Computes a 64-bit pHash (16-char hex string) from a 32x32 grayscale array.
 *
 * @param {Float64Array} gray32x32
 * @returns {string} 16-character lowercase hex string
 */
export function computePHashFromGrayscale(gray32x32) {
  if (gray32x32.length !== DCT_SIZE * DCT_SIZE) {
    throw new Error(`Expected ${DCT_SIZE * DCT_SIZE} grayscale pixels for pHash.`);
  }

  const lowFreq = compute2DDCT(gray32x32); // 64 values (8x8)
  const acValues = [];
  for (let i = 1; i < 64; i++) {
    acValues.push(lowFreq[i]);
  }
  acValues.sort((a, b) => a - b);

  // Median of the 63 AC coefficients
  const median = acValues[Math.floor(acValues.length / 2)];

  let hex = '';
  let nibble = 0;
  for (let i = 0; i < 64; i++) {
    const bit = lowFreq[i] > median ? 1 : 0;
    nibble = (nibble << 1) | bit;
    if ((i & 3) === 3) {
      hex += nibble.toString(16);
      nibble = 0;
    }
  }
  return hex;
}

/**
 * Computes a 64-bit pHash from a 32x32 RGBA pixel buffer.
 *
 * @param {Uint8ClampedArray|Uint8Array} rgba32x32
 * @returns {string} 16-character lowercase hex string
 */
export function computePHashFromRGBA(rgba32x32) {
  const gray = rgbaToGrayscale(rgba32x32, DCT_SIZE * DCT_SIZE);
  return computePHashFromGrayscale(gray);
}
