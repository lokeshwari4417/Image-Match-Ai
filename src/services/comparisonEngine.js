import { CLASSIFICATION } from '../constants/config.js';
import { compareImages } from './similarityEngine.js';

/**
 * Union-Find helper for grouping connected visually similar images.
 */
class DisjointSet {
  constructor(size) {
    this.parent = Array.from({ length: size }, (_, i) => i);
    this.rank = new Array(size).fill(0);
  }

  find(x) {
    if (this.parent[x] !== x) {
      this.parent[x] = this.find(this.parent[x]);
    }
    return this.parent[x];
  }

  union(a, b) {
    const rootA = this.find(a);
    const rootB = this.find(b);
    if (rootA === rootB) return;
    if (this.rank[rootA] < this.rank[rootB]) {
      this.parent[rootA] = rootB;
    } else if (this.rank[rootA] > this.rank[rootB]) {
      this.parent[rootB] = rootA;
    } else {
      this.parent[rootB] = rootA;
      this.rank[rootA]++;
    }
  }
}

/**
 * Runs pairwise comparisons across all processed images, groups exact duplicates
 * separately from visually similar groups, and computes per-image classifications.
 *
 * @param {Array<object>} images Processed image records with sha256, pHash, dHash
 * @param {number} similarityThreshold Configurable threshold (50-98)
 * @returns {object} Full analysis results
 */
export function analyzeImageCollection(images, similarityThreshold = 80) {
  if (!Array.isArray(images) || images.length === 0) {
    return {
      images: [],
      pairs: [],
      exactGroups: [],
      similarGroups: [],
      summary: {
        totalImages: 0,
        exactDuplicateCount: 0,
        exactGroupCount: 0,
        similarPairCount: 0,
        similarImageCount: 0,
        similarGroupCount: 0,
        uniqueCount: 0,
        totalSizeBytes: 0,
        reclaimableBytes: 0,
      },
    };
  }

  // 1. Group exact duplicates by SHA-256
  const shaMap = new Map();
  for (let i = 0; i < images.length; i++) {
    const img = images[i];
    const key = img.sha256 || `__no_sha_${i}`;
    if (!shaMap.has(key)) {
      shaMap.set(key, []);
    }
    shaMap.get(key).push(img);
  }

  const exactGroups = [];
  const exactImageIds = new Set();
  const representatives = [];

  let exactGroupIndex = 1;
  for (const [sha256, groupImages] of shaMap.entries()) {
    representatives.push(groupImages[0]);
    if (groupImages.length > 1 && !sha256.startsWith('__no_sha_')) {
      const groupId = `exact-${exactGroupIndex}`;
      exactGroups.push({
        id: groupId,
        groupNumber: exactGroupIndex,
        type: 'exact',
        sha256,
        images: groupImages,
        similarity: 100,
      });
      groupImages.forEach((img) => exactImageIds.add(img.id));
      exactGroupIndex++;
    }
  }

  // 2. Pairwise visual similarity comparison across unique SHA-256 representatives
  //    (avoids redundant O(n^2) work for identical files)
  const pairs = [];
  const dsu = new DisjointSet(representatives.length);
  const repPairScores = new Map(); // key: `${repIdxA}-${repIdxB}` -> comparison

  for (let i = 0; i < representatives.length; i++) {
    for (let j = i + 1; j < representatives.length; j++) {
      const cmp = compareImages(representatives[i], representatives[j], similarityThreshold);
      if (cmp.isMatch) {
        dsu.union(i, j);
        repPairScores.set(`${i}-${j}`, cmp);
      }
    }
  }

  // Also record exact duplicate pairs for pairwise inspection
  for (const group of exactGroups) {
    for (let i = 0; i < group.images.length; i++) {
      for (let j = i + 1; j < group.images.length; j++) {
        pairs.push(compareImages(group.images[i], group.images[j], similarityThreshold));
      }
    }
  }

  // Expand representative matches to include all members of their exact groups
  for (const cmp of repPairScores.values()) {
    pairs.push(cmp);
  }

  // Sort pairs by combinedSimilarity descending
  pairs.sort((a, b) => b.combinedSimilarity - a.combinedSimilarity);

  // 3. Build visual similarity groups from connected components of representatives
  const componentMap = new Map();
  for (let i = 0; i < representatives.length; i++) {
    const root = dsu.find(i);
    if (!componentMap.has(root)) {
      componentMap.set(root, []);
    }
    componentMap.get(root).push(i);
  }

  const similarGroups = [];
  const similarImageIds = new Set();
  let simGroupIndex = 1;

  for (const repIndices of componentMap.values()) {
    if (repIndices.length < 2) continue;

    // Collect all images represented by these representatives
    const groupImages = [];
    for (const repIdx of repIndices) {
      const rep = representatives[repIdx];
      const members = shaMap.get(rep.sha256) || [rep];
      groupImages.push(...members);
    }

    // Compute average & max pair similarity within this group
    let simSum = 0;
    let simCount = 0;
    let maxSim = 0;
    let minSim = 100;

    for (let a = 0; a < repIndices.length; a++) {
      for (let b = a + 1; b < repIndices.length; b++) {
        const key =
          repIndices[a] < repIndices[b]
            ? `${repIndices[a]}-${repIndices[b]}`
            : `${repIndices[b]}-${repIndices[a]}`;
        const cmp = repPairScores.get(key);
        if (cmp) {
          simSum += cmp.combinedSimilarity;
          simCount++;
          if (cmp.combinedSimilarity > maxSim) maxSim = cmp.combinedSimilarity;
          if (cmp.combinedSimilarity < minSim) minSim = cmp.combinedSimilarity;
        }
      }
    }

    const avgSimilarity = simCount > 0 ? Number((simSum / simCount).toFixed(1)) : 0;

    similarGroups.push({
      id: `similar-${simGroupIndex}`,
      groupNumber: simGroupIndex,
      type: 'similar',
      images: groupImages,
      avgSimilarity,
      maxSimilarity: maxSim,
      minSimilarity: minSim,
    });

    groupImages.forEach((img) => similarImageIds.add(img.id));
    simGroupIndex++;
  }

  // 4. Annotate every image with its best match, classification, and group memberships
  const bestMatchById = new Map();
  for (const pair of pairs) {
    const currentA = bestMatchById.get(pair.imageAId);
    if (!currentA || pair.combinedSimilarity > currentA.similarity) {
      bestMatchById.set(pair.imageAId, {
        matchId: pair.imageBId,
        similarity: pair.combinedSimilarity,
        classification: pair.classification,
      });
    }
    const currentB = bestMatchById.get(pair.imageBId);
    if (!currentB || pair.combinedSimilarity > currentB.similarity) {
      bestMatchById.set(pair.imageBId, {
        matchId: pair.imageAId,
        similarity: pair.combinedSimilarity,
        classification: pair.classification,
      });
    }
  }

  const annotatedImages = images.map((img) => {
    const best = bestMatchById.get(img.id);
    const isExact = exactImageIds.has(img.id);
    const isSimilar = similarImageIds.has(img.id);

    let classification = CLASSIFICATION.UNIQUE;
    if (isExact) {
      classification = CLASSIFICATION.EXACT_DUPLICATE;
    } else if (best) {
      classification = best.classification;
    }

    return {
      ...img,
      classification,
      bestSimilarity: isExact ? 100 : best ? best.similarity : 0,
      bestMatchId: best ? best.matchId : null,
      inExactGroup: isExact,
      inSimilarGroup: isSimilar,
    };
  });

  // 5. Compute summary statistics
  const totalSizeBytes = images.reduce((acc, img) => acc + (img.size || 0), 0);
  const reclaimableBytes = exactGroups.reduce((acc, group) => {
    const extraCopies = group.images.slice(1);
    return acc + extraCopies.reduce((s, img) => s + (img.size || 0), 0);
  }, 0);

  const uniqueCount = annotatedImages.filter(
    (img) => img.classification === CLASSIFICATION.UNIQUE
  ).length;

  const similarPairCount = pairs.filter((p) => !p.exactMatch).length;
  const similarOnlyCount = annotatedImages.filter(
    (img) =>
      img.classification === CLASSIFICATION.VERY_SIMILAR ||
      img.classification === CLASSIFICATION.POTENTIALLY_SIMILAR
  ).length;

  return {
    images: annotatedImages,
    pairs,
    exactGroups,
    similarGroups,
    summary: {
      totalImages: images.length,
      exactDuplicateCount: exactImageIds.size,
      exactGroupCount: exactGroups.length,
      similarPairCount,
      similarImageCount: similarOnlyCount,
      similarGroupCount: similarGroups.length,
      uniqueCount,
      totalSizeBytes,
      reclaimableBytes,
    },
  };
}
