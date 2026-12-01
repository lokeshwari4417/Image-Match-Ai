import {
  MAX_FILE_SIZE_BYTES,
  MAX_FILE_SIZE_MB,
  SUPPORTED_EXTENSIONS,
  SUPPORTED_MIME_TYPES,
} from '../constants/config.js';
import { getFileExtension, getFormatLabel } from '../utils/formatters.js';

/**
 * Validates whether a File is a supported image within size limits.
 *
 * @param {File} file
 * @returns {{ valid: boolean, reason?: string }}
 */
export function validateImageFile(file) {
  if (!file || !(file instanceof File)) {
    return { valid: false, reason: 'Invalid file object.' };
  }

  const ext = getFileExtension(file.name);
  const hasSupportedMime = SUPPORTED_MIME_TYPES.includes(file.type);
  const hasSupportedExt = SUPPORTED_EXTENSIONS.includes(ext);

  if (!hasSupportedMime && !hasSupportedExt) {
    return {
      valid: false,
      reason: `Unsupported format (${file.type || ext || 'unknown'}). Supported: JPG, PNG, WEBP, BMP, GIF, AVIF.`,
    };
  }

  if (file.size === 0) {
    return { valid: false, reason: 'File is empty (0 bytes).' };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      reason: `File exceeds the ${MAX_FILE_SIZE_MB} MB per-image limit.`,
    };
  }

  return { valid: true };
}

/**
 * Decodes an image file in the browser to verify it is not corrupted
 * and extracts its natural dimensions + a lightweight thumbnail object URL.
 *
 * @param {File} file
 * @returns {Promise<object>}
 */
export async function loadImagePreview(file) {
  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('Browser could not decode this image file.'));
      element.src = objectUrl;
    });

    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;

    if (!width || !height) {
      throw new Error('Image has invalid dimensions (0x0).');
    }

    // Generate a lightweight thumbnail (max 320px) so we don't keep 50 full-res bitmaps in DOM
    const maxDim = 320;
    const scale = Math.min(1, maxDim / Math.max(width, height));
    const thumbW = Math.max(1, Math.round(width * scale));
    const thumbH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = thumbW;
    canvas.height = thumbH;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, thumbW, thumbH);
    ctx.drawImage(img, 0, 0, thumbW, thumbH);

    const thumbBlob = await new Promise((resolve) =>
      canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.82)
    );

    const thumbnailUrl = thumbBlob ? URL.createObjectURL(thumbBlob) : objectUrl;
    if (thumbBlob) {
      URL.revokeObjectURL(objectUrl);
    }

    return {
      id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      name: file.name,
      size: file.size,
      format: getFormatLabel(file),
      width,
      height,
      thumbnailUrl,
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

/**
 * Releases object URLs associated with uploaded/scanned image items.
 *
 * @param {Array<object>} items
 */
export function revokeImageResources(items) {
  if (!Array.isArray(items)) return;
  for (const item of items) {
    if (item?.thumbnailUrl && item.thumbnailUrl.startsWith('blob:')) {
      URL.revokeObjectURL(item.thumbnailUrl);
    }
  }
}
