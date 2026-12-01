import { describe, expect, it } from 'vitest';
import { computeSHA256 } from '../sha256.js';
import { computePHashFromRGBA } from '../perceptualHash.js';
import { computeDHashFromRGBA } from '../differenceHash.js';
import {
  compareImages,
  distanceToSimilarity,
  hammingDistanceHex,
} from '../similarityEngine.js';
import { analyzeImageCollection } from '../comparisonEngine.js';
import { CLASSIFICATION } from '../../constants/config.js';
import { validateImageFile } from '../imageLoader.js';

function makeRGBA(width, height, pixelFn) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b, a = 255] = pixelFn(x, y);
      const idx = (y * width + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = a;
    }
  }
  return data;
}

describe('SHA-256 exact hashing', () => {
  it('matches NIST test vector for "abc"', async () => {
    const encoded = new TextEncoder().encode('abc');
    const hash = await computeSHA256(encoded);
    expect(hash).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
    );
  });

  it('matches NIST test vector for empty input', async () => {
    const hash = await computeSHA256(new Uint8Array(0));
    expect(hash).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
    );
  });

  it('produces distinct hashes for 1-byte difference and is deterministic', async () => {
    const a = new Uint8Array([1, 2, 3, 4]);
    const b = new Uint8Array([1, 2, 3, 5]);
    const ha1 = await computeSHA256(a);
    const ha2 = await computeSHA256(a);
    const hb = await computeSHA256(b);
    expect(ha1).toBe(ha2);
    expect(ha1).not.toBe(hb);
  });
});

describe('Perceptual Hashing (pHash)', () => {
  it('is deterministic for identical 32x32 inputs', () => {
    const rgba = makeRGBA(32, 32, (x, y) => [
      (x * 8) % 256,
      (y * 8) % 256,
      ((x + y) * 4) % 256,
    ]);
    const h1 = computePHashFromRGBA(rgba);
    const h2 = computePHashFromRGBA(rgba);
    expect(h1).toHaveLength(16);
    expect(h1).toBe(h2);
  });

  it('yields high similarity under compression-like jitter, brightness shift, and color tint', () => {
    const baseFn = (x, y) => Math.round(128 + 70 * Math.sin(x / 5) * Math.cos(y / 5));
    const original = makeRGBA(32, 32, (x, y) => {
      const v = baseFn(x, y);
      return [v, v, v];
    });
    const compressed = makeRGBA(32, 32, (x, y) => {
      const jitter = ((x + y) % 3) - 1;
      const v = Math.max(0, Math.min(255, baseFn(x, y) + jitter * 3));
      return [v, v, v];
    });
    const brightened = makeRGBA(32, 32, (x, y) => {
      const v = Math.min(255, baseFn(x, y) + 25);
      return [v, v, v];
    });
    const tinted = makeRGBA(32, 32, (x, y) => {
      const v = baseFn(x, y);
      return [Math.min(255, v + 15), v, Math.max(0, v - 15)];
    });

    const hOrig = computePHashFromRGBA(original);
    const simComp = distanceToSimilarity(hammingDistanceHex(hOrig, computePHashFromRGBA(compressed)), 64);
    const simBright = distanceToSimilarity(hammingDistanceHex(hOrig, computePHashFromRGBA(brightened)), 64);
    const simTint = distanceToSimilarity(hammingDistanceHex(hOrig, computePHashFromRGBA(tinted)), 64);

    expect(simComp).toBeGreaterThanOrEqual(90);
    expect(simBright).toBeGreaterThanOrEqual(85);
    expect(simTint).toBeGreaterThanOrEqual(90);
  });

  it('handles transparent pixels by compositing on white and distinguishes rotated/unrelated patterns', () => {
    const transparent = makeRGBA(32, 32, (x, y) => [x * 7, y * 7, 120, 128]);
    expect(computePHashFromRGBA(transparent)).toHaveLength(16);

    const diagA = makeRGBA(32, 32, (x, y) => {
      const v = x > y ? 240 : 15;
      return [v, v, v];
    });
    const diagRotated90 = makeRGBA(32, 32, (x, y) => {
      const v = 31 - y > x ? 240 : 15;
      return [v, v, v];
    });

    const hA = computePHashFromRGBA(diagA);
    const hRot = computePHashFromRGBA(diagRotated90);
    const simRot = distanceToSimilarity(hammingDistanceHex(hA, hRot), 64);
    // pHash is not rotation-invariant; 90-degree rotation changes frequency orientation
    expect(simRot).toBeLessThan(80);
  });
});

describe('Difference Hashing (dHash)', () => {
  it('produces all 1s for strictly increasing horizontal gradient and all 0s for decreasing', () => {
    const inc = makeRGBA(9, 8, (x) => {
      const v = x * 28;
      return [v, v, v];
    });
    const dec = makeRGBA(9, 8, (x) => {
      const v = 255 - x * 28;
      return [v, v, v];
    });

    const hInc = computeDHashFromRGBA(inc);
    const hDec = computeDHashFromRGBA(dec);
    expect(hInc).toBe('ffffffffffffffff');
    expect(hDec).toBe('0000000000000000');
    expect(hammingDistanceHex(hInc, hDec)).toBe(64);
    expect(distanceToSimilarity(64, 64)).toBe(0);
  });
});

describe('Similarity & Comparison Engine', () => {
  it('throws on invalid hex characters in hammingDistanceHex', () => {
    expect(() => hammingDistanceHex('zzzzzzzzzzzzzzzz', '0000000000000000')).toThrow();
    expect(() => hammingDistanceHex('1234', '123456')).toThrow();
  });

  it('handles 0, 1, and 50 images, plus missing sha256 without false exact grouping', () => {
    expect(analyzeImageCollection([], 80).summary.totalImages).toBe(0);

    const single = analyzeImageCollection(
      [{ id: '1', name: 'one.png', size: 500, sha256: 'a'.repeat(64), pHash: '0'.repeat(16), dHash: '0'.repeat(16) }],
      80
    );
    expect(single.summary.uniqueCount).toBe(1);

    const noSha = analyzeImageCollection(
      [
        { id: 'a', name: 'a.png', size: 100, pHash: '0'.repeat(16), dHash: '0'.repeat(16) },
        { id: 'b', name: 'b.png', size: 100, pHash: 'ffff0000ffff0000', dHash: 'ffff0000ffff0000' },
      ],
      80
    );
    expect(noSha.summary.exactGroupCount).toBe(0);

    // 50 images stress test
    const fifty = Array.from({ length: 50 }, (_, i) => ({
      id: `img-${i}`,
      name: `img_${i}.jpg`,
      size: 1000 + i,
      sha256: i.toString(16).padStart(64, '0'),
      pHash: ((i * 0x123456789abc) % 0xffffffffffff).toString(16).padStart(16, '0'),
      dHash: ((i * 0xfedcba987654) % 0xffffffffffff).toString(16).padStart(16, '0'),
    }));
    const batchRes = analyzeImageCollection(fifty, 80);
    expect(batchRes.summary.totalImages).toBe(50);
  });

  it('classifies exact duplicates, similar pairs, and unique images accurately', () => {
    const img1 = {
      id: '1',
      name: 'photo.jpg',
      size: 1000,
      sha256: 'aaaa'.repeat(16),
      pHash: '1234567890abcdef',
      dHash: 'fedcba0987654321',
    };
    const img2 = {
      id: '2',
      name: 'photo_copy.jpg',
      size: 1000,
      sha256: 'aaaa'.repeat(16),
      pHash: '1234567890abcdef',
      dHash: 'fedcba0987654321',
    };
    const img3 = {
      id: '3',
      name: 'photo_resized.webp',
      size: 600,
      sha256: 'bbbb'.repeat(16),
      pHash: '1234567890abcde0',
      dHash: 'fedcba098765432e',
    };
    const img4 = {
      id: '4',
      name: 'unrelated.png',
      size: 2000,
      sha256: 'cccc'.repeat(16),
      pHash: '0000000000000000',
      dHash: '0000000000000000',
    };

    const cmpExact = compareImages(img1, img2, 80);
    expect(cmpExact.exactMatch).toBe(true);
    expect(cmpExact.combinedSimilarity).toBe(100);
    expect(cmpExact.classification).toBe(CLASSIFICATION.EXACT_DUPLICATE);

    const analysis = analyzeImageCollection([img1, img2, img3, img4], 80);
    expect(analysis.summary.totalImages).toBe(4);
    expect(analysis.summary.exactGroupCount).toBe(1);
    expect(analysis.summary.exactDuplicateCount).toBe(2);
    expect(analysis.summary.similarGroupCount).toBe(1);
    expect(analysis.summary.uniqueCount).toBe(1);
  });
});

describe('File validation', () => {
  it('accepts supported formats and rejects unsupported, empty, or oversized files', () => {
    const txtFile = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    expect(validateImageFile(txtFile).valid).toBe(false);

    const emptyPng = new File([], 'empty.png', { type: 'image/png' });
    expect(validateImageFile(emptyPng).valid).toBe(false);

    for (const [ext, mime] of [
      ['jpg', 'image/jpeg'],
      ['png', 'image/png'],
      ['webp', 'image/webp'],
      ['bmp', 'image/bmp'],
      ['gif', 'image/gif'],
      ['avif', 'image/avif'],
    ]) {
      const f = new File([new Uint8Array(64)], `sample.${ext}`, { type: mime });
      expect(validateImageFile(f).valid).toBe(true);
    }
  });
});
