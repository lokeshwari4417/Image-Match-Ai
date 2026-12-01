import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { DEFAULT_SETTINGS } from '../constants/config.js';
import {
  clearHistory as clearStoredHistory,
  clearPreferences,
  deleteHistoryEntry,
  loadHistory,
  loadSettings,
  saveScanToHistory,
  saveSettings,
} from '../services/historyService.js';
import { revokeImageResources } from '../services/imageLoader.js';
import { runImageScan } from '../services/scanRunner.js';
import { analyzeImageCollection } from '../services/comparisonEngine.js';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [activePage, setActivePage] = useState('dashboard');
  const [settings, setSettings] = useState(() => loadSettings());
  const [history, setHistory] = useState(() => loadHistory());
  const [uploadedImages, setUploadedImages] = useState([]);
  const [scanResult, setScanResult] = useState(null);
  const [selectedHistorySummary, setSelectedHistorySummary] = useState(null);
  const [comparisonPair, setComparisonPair] = useState({ imageAId: null, imageBId: null });
  const [selectedImageIds, setSelectedImageIds] = useState(() => new Set());
  const [scanProgress, setScanProgress] = useState({
    status: 'idle', // idle | running | cancelled | error | complete
    completed: 0,
    total: 0,
    currentName: '',
    stage: '',
    stageIndex: 0,
    errorMessage: '',
  });
  const [toast, setToast] = useState(null);

  const abortControllerRef = useRef(null);
  const uploadedImagesRef = useRef(uploadedImages);
  uploadedImagesRef.current = uploadedImages;

  const showToast = useCallback((message, type = 'info') => {
    setToast({ id: Date.now(), message, type });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      revokeImageResources(uploadedImagesRef.current);
    };
  }, []);

  const updateSettings = useCallback((partial) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      saveSettings(next);
      return next;
    });
  }, []);

  const resetAllSettings = useCallback(() => {
    clearPreferences();
    setSettings({ ...DEFAULT_SETTINGS });
    showToast('Settings reset to defaults.', 'success');
  }, [showToast]);

  const addUploadedImages = useCallback((newItems) => {
    setUploadedImages((prev) => [...prev, ...newItems]);
  }, []);

  const removeUploadedImage = useCallback((id) => {
    setUploadedImages((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) revokeImageResources([target]);
      return prev.filter((i) => i.id !== id);
    });
    setSelectedImageIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const removeImagesFromScan = useCallback(
    (idsToRemove) => {
      const idSet = new Set(idsToRemove);
      setUploadedImages((prev) => {
        const removing = prev.filter((i) => idSet.has(i.id));
        revokeImageResources(removing);
        return prev.filter((i) => !idSet.has(i.id));
      });
      setSelectedImageIds((prev) => {
        const next = new Set(prev);
        idsToRemove.forEach((id) => next.delete(id));
        return next;
      });

      setScanResult((prev) => {
        if (!prev) return null;
        const remaining = prev.images.filter((i) => !idSet.has(i.id));
        if (remaining.length === 0) return null;
        const recomputed = analyzeImageCollection(remaining, prev.thresholdUsed || settings.similarityThreshold);
        return {
          ...prev,
          ...recomputed,
        };
      });

      setComparisonPair((prev) => {
        if (!prev.imageAId && !prev.imageBId) return prev;
        if (idSet.has(prev.imageAId) || idSet.has(prev.imageBId)) {
          return { imageAId: null, imageBId: null };
        }
        return prev;
      });

      showToast(`Removed ${idsToRemove.length} image(s) from the current scan.`, 'info');
    },
    [settings.similarityThreshold, showToast]
  );

  const clearAllUploaded = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    revokeImageResources(uploadedImagesRef.current);
    setUploadedImages([]);
    setScanResult(null);
    setSelectedImageIds(new Set());
    setComparisonPair({ imageAId: null, imageBId: null });
    setScanProgress({
      status: 'idle',
      completed: 0,
      total: 0,
      currentName: '',
      stage: '',
      stageIndex: 0,
      errorMessage: '',
    });
  }, []);

  const startScan = useCallback(
    async (itemsOverride = null) => {
      const targetItems = itemsOverride || uploadedImagesRef.current;
      if (!targetItems || targetItems.length === 0) {
        showToast('Upload at least one valid image before starting analysis.', 'warning');
        return;
      }

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setScanProgress({
        status: 'running',
        completed: 0,
        total: targetItems.length,
        currentName: targetItems[0]?.name || '',
        stage: 'Loading images',
        stageIndex: 1,
        errorMessage: '',
      });

      try {
        const result = await runImageScan(targetItems, {
          similarityThreshold: settings.similarityThreshold,
          signal: controller.signal,
          onProgress: ({ completed, total, currentName, stage, stageIndex }) => {
            setScanProgress((prev) => ({
              ...prev,
              status: 'running',
              completed,
              total,
              currentName,
              stage: stage || prev.stage,
              stageIndex: stageIndex || prev.stageIndex,
            }));
          },
        });

        setScanResult(result);
        setSelectedHistorySummary(null);
        setSelectedImageIds(new Set());

        // Pre-populate comparison pair if matches exist
        if (result.pairs.length > 0) {
          setComparisonPair({
            imageAId: result.pairs[0].imageAId,
            imageBId: result.pairs[0].imageBId,
          });
        } else if (result.images.length >= 2) {
          setComparisonPair({
            imageAId: result.images[0].id,
            imageBId: result.images[1].id,
          });
        } else {
          setComparisonPair({ imageAId: null, imageBId: null });
        }

        if (settings.saveHistory) {
          const updatedHistory = saveScanToHistory(result);
          setHistory(updatedHistory);
        }

        setScanProgress({
          status: 'complete',
          completed: targetItems.length,
          total: targetItems.length,
          currentName: '',
          errorMessage: '',
        });

        showToast(
          `Analysis complete: ${result.summary.exactGroupCount} exact & ${result.summary.similarGroupCount} similar groups found.`,
          'success'
        );
        setActivePage('results');
      } catch (err) {
        if (err?.name === 'AbortError') {
          setScanProgress({
            status: 'cancelled',
            completed: 0,
            total: 0,
            currentName: '',
            errorMessage: '',
          });
          showToast('Scan cancelled.', 'info');
        } else {
          setScanProgress({
            status: 'error',
            completed: 0,
            total: 0,
            currentName: '',
            errorMessage: err?.message || 'Unexpected error during analysis.',
          });
          showToast(err?.message || 'Scan failed.', 'error');
        }
      }
    },
    [settings.saveHistory, settings.similarityThreshold, showToast]
  );

  const cancelScan = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  const openComparison = useCallback((imageAId, imageBId) => {
    setComparisonPair({ imageAId, imageBId });
    setActivePage('comparison');
  }, []);

  const toggleImageSelection = useCallback((id) => {
    setSelectedImageIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const selectManyImages = useCallback((ids) => {
    setSelectedImageIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.add(id));
      return next;
    });
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedImageIds(new Set());
  }, []);

  const removeHistoryItem = useCallback((id) => {
    const updated = deleteHistoryEntry(id);
    setHistory(updated);
    setSelectedHistorySummary((prev) => (prev?.id === id ? null : prev));
  }, []);

  const clearAllHistory = useCallback(() => {
    setHistory(clearStoredHistory());
    setSelectedHistorySummary(null);
    showToast('Scan history cleared.', 'info');
  }, [showToast]);

  const value = {
    activePage,
    setActivePage,
    settings,
    updateSettings,
    resetAllSettings,
    history,
    selectedHistorySummary,
    setSelectedHistorySummary,
    removeHistoryItem,
    clearAllHistory,
    uploadedImages,
    addUploadedImages,
    removeUploadedImage,
    removeImagesFromScan,
    clearAllUploaded,
    scanResult,
    scanProgress,
    startScan,
    cancelScan,
    comparisonPair,
    setComparisonPair,
    openComparison,
    selectedImageIds,
    toggleImageSelection,
    selectManyImages,
    clearSelection,
    toast,
    showToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within AppProvider');
  }
  return ctx;
}
