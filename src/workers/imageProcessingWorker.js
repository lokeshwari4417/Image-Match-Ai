import { computeSHA256 } from '../services/sha256.js';
import { computePHashFromRGBA } from '../services/perceptualHash.js';
import { computeDHashFromRGBA } from '../services/differenceHash.js';

let cancelled = false;

self.onmessage = async (event) => {
  const { type, payload } = event.data || {};

  if (type === 'CANCEL') {
    cancelled = true;
    return;
  }

  if (type === 'PROCESS_BATCH') {
    cancelled = false;
    const { items } = payload;
    const results = [];
    const errors = [];

    for (let i = 0; i < items.length; i++) {
      if (cancelled) {
        self.postMessage({ type: 'CANCELLED' });
        return;
      }

      const item = items[i];
      try {
        self.postMessage({
          type: 'PROGRESS',
          payload: {
            completed: i,
            total: items.length,
            currentName: item.name,
            stage: 'Loading images',
            stageIndex: 1,
          },
        });

        const buffer = await item.file.arrayBuffer();

        self.postMessage({
          type: 'PROGRESS',
          payload: {
            completed: i,
            total: items.length,
            currentName: item.name,
            stage: 'Generating SHA-256 hashes',
            stageIndex: 2,
          },
        });
        const sha256 = await computeSHA256(buffer);

        const bitmap = await createImageBitmap(item.file);

        // 1. pHash (32x32)
        self.postMessage({
          type: 'PROGRESS',
          payload: {
            completed: i,
            total: items.length,
            currentName: item.name,
            stage: 'Calculating pHash',
            stageIndex: 3,
          },
        });
        const pCanvas = new OffscreenCanvas(32, 32);
        const pCtx = pCanvas.getContext('2d', { willReadFrequently: true });
        pCtx.fillStyle = '#FFFFFF';
        pCtx.fillRect(0, 0, 32, 32);
        pCtx.drawImage(bitmap, 0, 0, 32, 32);
        const pData = pCtx.getImageData(0, 0, 32, 32).data;
        const pHash = computePHashFromRGBA(pData);

        // 2. dHash (9x8)
        self.postMessage({
          type: 'PROGRESS',
          payload: {
            completed: i,
            total: items.length,
            currentName: item.name,
            stage: 'Calculating dHash',
            stageIndex: 4,
          },
        });
        const dCanvas = new OffscreenCanvas(9, 8);
        const dCtx = dCanvas.getContext('2d', { willReadFrequently: true });
        dCtx.fillStyle = '#FFFFFF';
        dCtx.fillRect(0, 0, 9, 8);
        dCtx.drawImage(bitmap, 0, 0, 9, 8);
        const dData = dCtx.getImageData(0, 0, 9, 8).data;
        const dHash = computeDHashFromRGBA(dData);

        bitmap.close();

        results.push({
          id: item.id,
          sha256,
          pHash,
          dHash,
        });
      } catch (err) {
        errors.push({
          id: item.id,
          name: item.name,
          error: err?.message || 'Failed to process image.',
        });
      }

      self.postMessage({
        type: 'PROGRESS',
        payload: {
          completed: i + 1,
          total: items.length,
          currentName: item.name,
          stage: 'Calculating dHash',
          stageIndex: 4,
        },
      });
    }

    if (cancelled) {
      self.postMessage({ type: 'CANCELLED' });
      return;
    }

    self.postMessage({
      type: 'COMPLETE',
      payload: { results, errors },
    });
  }
};
