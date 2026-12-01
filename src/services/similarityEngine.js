import { CLASSIFICATION } from '../constants/config.js';

// 4-bit popcount lookup table for fast hex Hamming distance
const NIBBLE_POPCOUNT = [0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4];

/**
 * Computes the Hamming distance between two equal-length hex strings.
 * For 64-bit hashes (16 hex characters), distance ranges from 0 to 64.
 *
 * @param {string} hexA
 * @param {string} hexB
 * @returns {number}
 */
export function hammingDistanceHex(hexA, hexB) {
  if (!hexA || !hexB || hexA.length !== hexB.length) {
    throw new Error('Hashes must be non-empty strings of equal length.');
  }
  let distance = 0;
  for (let i = 0; i < hexA.length; i++) {
    const a = parseInt(hexA[i], 16);
    const b = parseInt(hexB[i], 16);
    if (Number.isNaN(a) || Number.isNaN(b)) {
      throw new Error('Hashes must contain valid hexadecimal characters.');
    }
    distance += NIBBLE_POPCOUNT[a ^ b];
  }
  return distance;
}

/**
 * Converts a 64-bit Hamming distance to a similarity percentage:
 * (1 - distance / 64) * 100
 *
 * @param {number} distance
 * @param {number} bits
 * @returns {number} 0..100
 */
export function distanceToSimilarity(distance, bits = 64) {
  const clamped = Math.max(0, Math.min(bits, distance));
  return ((1 - clamped / bits) * 100);
}

/**
 * Compares two processed image records using SHA-256, pHash, and dHash.
 *
 * @param {object} imgA
 * @param {object} imgB
 * @param {number} similarityThreshold Configurable threshold (e.g., 80)
 * @returns {object} Detailed pairwise similarity metrics
 */
export function compareImages(imgA, imgB, similarityThreshold = 80) {
  const exactMatch = Boolean(imgA.sha256 && imgB.sha256 && imgA.sha256 === imgB.sha256);

  const pHashDistance = hammingDistanceHex(imgA.pHash, imgB.pHash);
  const dHashDistance = hammingDistanceHex(imgA.dHash, imgB.dHash);

  const pHashSimilarity = distanceToSimilarity(pHashDistance, 64);
  const dHashSimilarity = distanceToSimilarity(dHashDistance, 64);

  // Weighted algorithmic visual similarity (pHash captures frequency structure, dHash captures gradients)
  const combinedSimilarity = exactMatch
    ? 100
    : Number((0.65 * pHashSimilarity + 0.35 * dHashSimilarity).toFixed(1));

  const verySimilarCutoff = Math.min(96, Math.max(similarityThreshold + 10, 90));

  let classification = CLASSIFICATION.UNIQUE;
  if (exactMatch) {
    classification = CLASSIFICATION.EXACT_DUPLICATE;
  } else if (
    combinedSimilarity >= verySimilarCutoff &&
    pHashSimilarity >= similarityThreshold - 10 &&
    dHashSimilarity >= similarityThreshold - 12
  ) {
    classification = CLASSIFICATION.VERY_SIMILAR;
  } else if (
    combinedSimilarity >= similarityThreshold &&
    pHashSimilarity >= similarityThreshold - 15 &&
    dHashSimilarity >= similarityThreshold - 18
  ) {
    classification = CLASSIFICATION.POTENTIALLY_SIMILAR;
  }

  return {
    imageAId: imgA.id,
    imageBId: imgB.id,
    exactMatch,
    pHashDistance,
    dHashDistance,
    pHashSimilarity: Number(pHashSimilarity.toFixed(1)),
    dHashSimilarity: Number(dHashSimilarity.toFixed(1)),
    combinedSimilarity,
    classification,
    isMatch: classification !== CLASSIFICATION.UNIQUE,
  };
}
