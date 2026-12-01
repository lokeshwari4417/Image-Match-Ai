// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearHistory,
  clearPreferences,
  deleteHistoryEntry,
  loadHistory,
  loadSettings,
  saveScanToHistory,
  saveSettings,
} from '../historyService.js';
import { generatePDFReport } from '../reportGenerator.js';

describe('History & Settings Service', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('persists and clamps settings safely', () => {
    saveSettings({ similarityThreshold: 92, maxImagesPerScan: 25, autoScan: true, saveHistory: false });
    const loaded = loadSettings();
    expect(loaded.similarityThreshold).toBe(92);
    expect(loaded.maxImagesPerScan).toBe(25);
    expect(loaded.autoScan).toBe(true);

    clearPreferences();
    expect(loadSettings().similarityThreshold).toBe(80);
  });

  it('handles corrupted localStorage data gracefully', () => {
    localStorage.setItem('imagematch_ai_settings_v1', '{broken-json');
    expect(loadSettings().similarityThreshold).toBe(80);

    localStorage.setItem('imagematch_ai_history_v1', 'not-json');
    expect(loadHistory()).toEqual([]);

    localStorage.setItem(
      'imagematch_ai_history_v1',
      JSON.stringify([null, { id: 'bad' }, { id: 'ok-1', summary: { totalImages: 3 } }])
    );
    const filtered = loadHistory();
    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe('ok-1');
  });

  it('saves, deletes, and clears scan history', () => {
    const scan = {
      scannedAt: new Date().toISOString(),
      durationMs: 120,
      thresholdUsed: 80,
      summary: { totalImages: 4, exactDuplicateCount: 2, similarPairCount: 1, uniqueCount: 1 },
      exactGroups: [{ groupNumber: 1, images: [{ name: 'a.jpg' }, { name: 'b.jpg' }] }],
      similarGroups: [],
    };

    const list = saveScanToHistory(scan);
    expect(list).toHaveLength(1);
    const afterDel = deleteHistoryEntry(list[0].id);
    expect(afterDel).toHaveLength(0);

    saveScanToHistory(scan);
    expect(clearHistory()).toEqual([]);
  });
});

describe('PDF Report Generator', () => {
  it('throws when no scan results are provided', () => {
    expect(() => generatePDFReport(null)).toThrow();
  });

  it('generates multi-page PDF with long/special filenames and 50 images without crashing', () => {
    const images = Array.from({ length: 50 }, (_, i) => ({
      name: `very_long_filename_with_special_chars_🚀_#_${i}_example_image_asset_export_final_v2.png`,
      width: 1920,
      height: 1080,
      size: 204800,
      format: 'PNG',
      bestSimilarity: 95,
    }));

    const mockResult = {
      scannedAt: new Date().toISOString(),
      durationMs: 450,
      thresholdUsed: 80,
      summary: {
        totalImages: 50,
        exactDuplicateCount: 10,
        exactGroupCount: 2,
        similarPairCount: 5,
        similarGroupCount: 1,
        uniqueCount: 35,
        totalSizeBytes: 10240000,
        reclaimableBytes: 1638400,
      },
      exactGroups: [
        { groupNumber: 1, sha256: 'a'.repeat(64), images: images.slice(0, 5) },
        { groupNumber: 2, sha256: 'b'.repeat(64), images: images.slice(5, 10) },
      ],
      similarGroups: [
        { groupNumber: 1, avgSimilarity: 91.5, images: images.slice(10, 20) },
      ],
    };

    // jsPDF save() creates a blob URL / anchor click in jsdom; spy to avoid navigation warning
    const createObjSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock');
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    expect(() => generatePDFReport(mockResult)).not.toThrow();

    createObjSpy.mockRestore();
    revokeSpy.mockRestore();
  });
});
