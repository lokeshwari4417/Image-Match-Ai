import { computeSHA256 } from './sha256.js';
import { computePHashFromRGBA } from './perceptualHash.js';
import { computeDHashFromRGBA } from './differenceHash.js';
import { analyzeImageCollection } from './comparisonEngine.js';

/**
 * Main-thread fallback for environments without OffscreenCanvas or Web Workers.
 */
async function processOnMainThread(items, onProgress, signal) {
  const results = [];
  const errors = [];

  for (let i = 0; i < items.length; i++) {
    if (signal?.aborted) {
      throw new DOMException('Scan cancelled', 'AbortError');
    }

    const item = items[i];
    try {
      onProgress?.({
        completed: i,
        total: items.length,
        currentName: item.name,
        stage: 'Loading images',
        stageIndex: 1,
      });

      const buffer = await item.file.arrayBuffer();

      onProgress?.({
        completed: i,
        total: items.length,
        currentName: item.name,
        stage: 'Generating SHA-256 hashes',
        stageIndex: 2,
      });
      const sha256 = await computeSHA256(buffer);

      const url = URL.createObjectURL(item.file);
      try {
        const img = await new Promise((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error('Image decoding failed.'));
          el.src = url;
        });

        onProgress?.({
          completed: i,
          total: items.length,
          currentName: item.name,
          stage: 'Calculating pHash',
          stageIndex: 3,
        });
        const pCanvas = document.createElement('canvas');
        pCanvas.width = 32;
        pCanvas.height = 32;
        const pCtx = pCanvas.getContext('2d', { willReadFrequently: true });
        pCtx.fillStyle = '#FFFFFF';
        pCtx.fillRect(0, 0, 32, 32);
        pCtx.drawImage(img, 0, 0, 32, 32);
        const pHash = computePHashFromRGBA(pCtx.getImageData(0, 0, 32, 32).data);

        onProgress?.({
          completed: i,
          total: items.length,
          currentName: item.name,
          stage: 'Calculating dHash',
          stageIndex: 4,
        });
        const dCanvas = document.createElement('canvas');
        dCanvas.width = 9;
        dCanvas.height = 8;
        const dCtx = dCanvas.getContext('2d', { willReadFrequently: true });
        dCtx.fillStyle = '#FFFFFF';
        dCtx.fillRect(0, 0, 9, 8);
        dCtx.drawImage(img, 0, 0, 9, 8);
        const dHash = computeDHashFromRGBA(dCtx.getImageData(0, 0, 9, 8).data);

        results.push({ id: item.id, sha256, pHash, dHash });
      } finally {
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      errors.push({
        id: item.id,
        name: item.name,
        error: err?.message || 'Failed to process image.',
      });
    }

    onProgress?.({
      completed: i + 1,
      total: items.length,
      currentName: item.name,
      stage: 'Calculating dHash',
      stageIndex: 4,
    });
  }

  return { results, errors };
}

/**
 * Runs image hashing in a Web Worker (or main-thread fallback) and performs
 * pairwise similarity analysis.
 */
export async function runImageScan(items, { similarityThreshold = 80, onProgress, signal } = {}) {
  const startTime = performance.now();
  const canUseWorker =
    typeof Worker !== 'undefined' &&
    typeof OffscreenCanvas !== 'undefined' &&
    typeof createImageBitmap !== 'undefined';

  let processed;

  if (canUseWorker) {
    processed = await new Promise((resolve, reject) => {
      const worker = new Worker(
        new URL('../workers/imageProcessingWorker.js', import.meta.url),
        { type: 'module' }
      );

      const handleAbort = () => {
        worker.postMessage({ type: 'CANCEL' });
        worker.terminate();
        reject(new DOMException('Scan cancelled', 'AbortError'));
      };

      if (signal) {
        if (signal.aborted) {
          handleAbort();
          return;
        }
        signal.addEventListener('abort', handleAbort, { once: true });
      }

      worker.onmessage = (event) => {
        const { type, payload } = event.data || {};
        if (type === 'PROGRESS') {
          onProgress?.(payload);
        } else if (type === 'COMPLETE') {
          signal?.removeEventListener('abort', handleAbort);
          worker.terminate();
          resolve(payload);
        } else if (type === 'CANCELLED') {
          signal?.removeEventListener('abort', handleAbort);
          worker.terminate();
          reject(new DOMException('Scan cancelled', 'AbortError'));
        }
      };

      worker.onerror = (err) => {
        signal?.removeEventListener('abort', handleAbort);
        worker.terminate();
        reject(new Error(err?.message || 'Worker processing error.'));
      };

      worker.postMessage({
        type: 'PROCESS_BATCH',
        payload: {
          items: items.map((item) => ({
            id: item.id,
            name: item.name,
            file: item.file,
          })),
        },
      });
    });
  } else {
    processed = await processOnMainThread(items, onProgress, signal);
  }

  if (signal?.aborted) {
    throw new DOMException('Scan cancelled', 'AbortError');
  }

  onProgress?.({
    completed: items.length,
    total: items.length,
    currentName: 'Pairwise Hamming distance matrix',
    stage: 'Comparing image pairs',
    stageIndex: 5,
  });

  const hashMap = new Map(processed.results.map((r) => [r.id, r]));
  const hashedItems = items
    .filter((item) => hashMap.has(item.id))
    .map((item) => ({
      ...item,
      ...hashMap.get(item.id),
    }));

  onProgress?.({
    completed: items.length,
    total: items.length,
    currentName: 'Building duplicate & similarity groups',
    stage: 'Grouping results',
    stageIndex: 6,
  });

  const analysis = analyzeImageCollection(hashedItems, similarityThreshold);

  onProgress?.({
    completed: items.length,
    total: items.length,
    currentName: 'Finalizing summary & report metrics',
    stage: 'Preparing report data',
    stageIndex: 7,
  });

  const durationMs = Math.round(performance.now() - startTime);

  return {
    ...analysis,
    errors: processed.errors,
    durationMs,
    thresholdUsed: similarityThreshold,
    scannedAt: new Date().toISOString(),
  };
}
