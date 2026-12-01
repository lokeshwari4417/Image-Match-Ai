export const SUPPORTED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/bmp',
  'image/gif',
  'image/avif',
];

export const SUPPORTED_EXTENSIONS = [
  'jpg',
  'jpeg',
  'png',
  'webp',
  'bmp',
  'gif',
  'avif',
];

export const MAX_FILE_SIZE_MB = 15;
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
export const MAX_IMAGES_LIMIT = 50;

export const DEFAULT_SETTINGS = {
  similarityThreshold: 80,
  maxImagesPerScan: 50,
  autoScan: false,
  saveHistory: true,
};

export const CLASSIFICATION = {
  EXACT_DUPLICATE: 'exact',
  VERY_SIMILAR: 'very_similar',
  POTENTIALLY_SIMILAR: 'potentially_similar',
  UNIQUE: 'unique',
};

export const CLASSIFICATION_LABELS = {
  [CLASSIFICATION.EXACT_DUPLICATE]: 'Exact Duplicate',
  [CLASSIFICATION.VERY_SIMILAR]: 'Very Similar',
  [CLASSIFICATION.POTENTIALLY_SIMILAR]: 'Potentially Similar',
  [CLASSIFICATION.UNIQUE]: 'Unique',
};
