import { rgbaToGrayscale } from './perceptualHash.js';

const DHASH_WIDTH = 9;
const DHASH_HEIGHT = 8;

/**
 * Computes a 64-bit Difference Hash (dHash) from a 9x8 grayscale array.
 * Compares each pixel with its right neighbor: bit = gray[x] < gray[x+1] ? 1 : 0.
 *
 * @param {Float64Array} gray9x8
 * @returns {string} 16-character lowercase hex string
 */
export function computeDHashFromGrayscale(gray9x8) {
  if (gray9x8.length !== DHASH_WIDTH * DHASH_HEIGHT) {
    throw new Error(`Expected ${DHASH_WIDTH * DHASH_HEIGHT} grayscale pixels for dHash.`);
  }

  let hex = '';
  let nibble = 0;
  let bitIndex = 0;

  for (let y = 0; y < DHASH_HEIGHT; y++) {
    const rowOffset = y * DHASH_WIDTH;
    for (let x = 0; x < DHASH_WIDTH - 1; x++) {
      const bit = gray9x8[rowOffset + x] < gray9x8[rowOffset + x + 1] ? 1 : 0;
      nibble = (nibble << 1) | bit;
      if ((bitIndex & 3) === 3) {
        hex += nibble.toString(16);
        nibble = 0;
      }
      bitIndex++;
    }
  }

  return hex;
}

/**
 * Computes a 64-bit dHash from a 9x8 RGBA pixel buffer.
 *
 * @param {Uint8ClampedArray|Uint8Array} rgba9x8
 * @returns {string} 16-character lowercase hex string
 */
export function computeDHashFromRGBA(rgba9x8) {
  const gray = rgbaToGrayscale(rgba9x8, DHASH_WIDTH * DHASH_HEIGHT);
  return computeDHashFromGrayscale(gray);
}
