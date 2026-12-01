import { DEFAULT_SETTINGS } from '../constants/config.js';

const SETTINGS_KEY = 'imagematch_ai_settings_v1';
const HISTORY_KEY = 'imagematch_ai_history_v1';
const MAX_HISTORY_ITEMS = 25;

export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      similarityThreshold: Math.min(98, Math.max(50, Number(parsed.similarityThreshold) || DEFAULT_SETTINGS.similarityThreshold)),
      maxImagesPerScan: Math.min(50, Math.max(2, Number(parsed.maxImagesPerScan) || DEFAULT_SETTINGS.maxImagesPerScan)),
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}

export function clearPreferences() {
  try {
    localStorage.removeItem(SETTINGS_KEY);
    return true;
  } catch {
    return false;
  }
}

export function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        item.summary &&
        typeof item.summary === 'object'
    );
  } catch {
    return [];
  }
}

/**
 * Saves only lightweight metadata and group summaries (never image files or base64).
 */
export function saveScanToHistory(scanResult) {
  if (!scanResult?.summary) return loadHistory();

  const entry = {
    id: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    scannedAt: scanResult.scannedAt || new Date().toISOString(),
    durationMs: scanResult.durationMs || 0,
    thresholdUsed: scanResult.thresholdUsed || 80,
    summary: { ...scanResult.summary },
    exactGroups: (scanResult.exactGroups || []).map((g) => ({
      groupNumber: g.groupNumber,
      count: g.images.length,
      filenames: g.images.map((img) => img.name),
    })),
    similarGroups: (scanResult.similarGroups || []).map((g) => ({
      groupNumber: g.groupNumber,
      count: g.images.length,
      avgSimilarity: g.avgSimilarity,
      filenames: g.images.map((img) => img.name),
    })),
  };

  try {
    const existing = loadHistory();
    const updated = [entry, ...existing].slice(0, MAX_HISTORY_ITEMS);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return loadHistory();
  }
}

export function deleteHistoryEntry(id) {
  try {
    const existing = loadHistory();
    const updated = existing.filter((item) => item.id !== id);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return loadHistory();
  }
}

export function clearHistory() {
  try {
    localStorage.removeItem(HISTORY_KEY);
    return [];
  } catch {
    return [];
  }
}
