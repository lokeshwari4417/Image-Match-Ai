import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Eye,
  FolderOpen,
  ImagePlus,
  Loader2,
  Play,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { loadImagePreview, validateImageFile } from '../services/imageLoader.js';
import { formatBytes } from '../utils/formatters.js';
import { ConfirmDialog } from '../components/common/ConfirmDialog.jsx';
import { ImagePreviewModal } from '../components/common/ImagePreviewModal.jsx';

const SCAN_STAGES = [
  'Loading images',
  'Generating SHA-256 hashes',
  'Calculating pHash',
  'Calculating dHash',
  'Comparing image pairs',
  'Grouping results',
  'Preparing report data',
];

export function Scanner() {
  const {
    uploadedImages,
    addUploadedImages,
    removeUploadedImage,
    removeImagesFromScan,
    clearAllUploaded,
    selectedImageIds,
    toggleImageSelection,
    selectManyImages,
    clearSelection,
    settings,
    scanProgress,
    startScan,
    cancelScan,
    showToast,
  } = useApp();

  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [validationErrors, setValidationErrors] = useState([]);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [confirmRemoveSelectedOpen, setConfirmRemoveSelectedOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);

  const isScanning = scanProgress.status === 'running';

  const duplicateSignatureSet = useMemo(() => {
    const counts = new Map();
    for (const img of uploadedImages) {
      const sig = `${img.name}::${img.size}`;
      counts.set(sig, (counts.get(sig) || 0) + 1);
    }
    const dups = new Set();
    for (const [sig, count] of counts.entries()) {
      if (count > 1) dups.add(sig);
    }
    return dups;
  }, [uploadedImages]);

  const totalSize = useMemo(
    () => uploadedImages.reduce((acc, img) => acc + (img.size || 0), 0),
    [uploadedImages]
  );

  const handleFilesSelected = async (fileList) => {
    if (!fileList || fileList.length === 0) return;

    const incoming = Array.from(fileList);
    const remainingSlots = settings.maxImagesPerScan - uploadedImages.length;

    if (remainingSlots <= 0) {
      showToast(
        `Maximum of ${settings.maxImagesPerScan} images per scan reached.`,
        'warning'
      );
      return;
    }

    const toProcess = incoming.slice(0, remainingSlots);
    const newErrors = [];

    if (incoming.length > remainingSlots) {
      newErrors.push({
        name: 'Batch Limit',
        reason: `Only ${remainingSlots} more image(s) allowed (limit: ${settings.maxImagesPerScan}). Extra files were skipped.`,
      });
    }

    const loadedItems = [];
    setUploadProgress({ current: 0, total: toProcess.length });

    for (let i = 0; i < toProcess.length; i++) {
      const file = toProcess[i];
      const check = validateImageFile(file);
      if (!check.valid) {
        newErrors.push({ name: file.name, reason: check.reason });
      } else {
        try {
          const item = await loadImagePreview(file);
          loadedItems.push(item);
        } catch (err) {
          newErrors.push({
            name: file.name,
            reason: err?.message || 'Unable to decode image.',
          });
        }
      }
      setUploadProgress({ current: i + 1, total: toProcess.length });
    }

    setUploadProgress(null);

    if (newErrors.length > 0) {
      setValidationErrors((prev) => [...newErrors, ...prev].slice(0, 12));
    }

    if (loadedItems.length > 0) {
      addUploadedImages(loadedItems);
      showToast(`Added ${loadedItems.length} valid image(s) to gallery.`, 'success');

      if (settings.autoScan && uploadedImages.length + loadedItems.length >= 2) {
        startScan([...uploadedImages, ...loadedItems]);
      }
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (isScanning) return;
    handleFilesSelected(e.dataTransfer.files);
  };

  const progressPercent =
    scanProgress.total > 0
      ? Math.round((scanProgress.completed / scanProgress.total) * 100)
      : 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl sm:text-[42px] font-extrabold text-[#28202E] tracking-tight leading-tight">
            Bring Your Images Together
          </h1>
          <p className="text-base sm:text-[18px] text-[#766D7D] mt-2">
            Upload multiple images and let ImageMatch AI discover duplicates and visual similarities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {uploadedImages.length > 0 && !isScanning && (
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-[#EEE8F2] bg-white text-[15px] font-semibold text-[#FF786E] hover:bg-[#FFE8F0]/50 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Clear All
            </button>
          )}

          {isScanning ? (
            <button
              type="button"
              onClick={cancelScan}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#FF786E] hover:bg-[#f2645a] text-white text-base font-semibold shadow-sm transition-all cursor-pointer"
            >
              <XCircle className="w-5 h-5" />
              Cancel Scan
            </button>
          ) : (
            <button
              type="button"
              disabled={uploadedImages.length === 0}
              onClick={() => startScan()}
              className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#FF786E] text-white text-base font-semibold shadow-md hover:shadow-lg hover:scale-[1.02] active:scale-98 disabled:opacity-45 disabled:hover:scale-100 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              <Play className="w-5 h-5" />
              Start Analysis
            </button>
          )}
        </div>
      </div>

      {/* 7-Stage Live Scanning Screen */}
      {isScanning && (
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white border border-[#DFD1FF] rounded-3xl p-7 shadow-md space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#F0E9FF] text-[#8B5CF6] flex items-center justify-center relative">
                <Sparkles className="w-7 h-7 animate-pulse" />
              </div>
              <div>
                <span className="text-sm font-semibold uppercase tracking-wider text-[#8B5CF6]">
                  {scanProgress.stage || 'Processing images'}
                </span>
                <h2 className="font-display text-2xl font-bold text-[#28202E]">
                  Analyzing {scanProgress.completed} of {scanProgress.total} images
                </h2>
                <p className="text-sm text-[#766D7D] truncate max-w-md">
                  Current: {scanProgress.currentName}
                </p>
              </div>
            </div>

            <div className="text-left sm:text-right">
              <span className="font-display text-4xl font-extrabold text-[#472B52]">
                {progressPercent}%
              </span>
              <span className="block text-sm text-[#766D7D]">Processed locally</span>
            </div>
          </div>

          <div className="h-3.5 bg-[#FAF8FC] border border-[#EEE8F2] rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#8B5CF6] to-[#FF786E] transition-all duration-200 rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* 7 Real Stages */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {SCAN_STAGES.map((stageName, idx) => {
              const stepNum = idx + 1;
              const currentIdx = scanProgress.stageIndex || 1;
              const isDone = stepNum < currentIdx;
              const isCurrent = stepNum === currentIdx;
              return (
                <div
                  key={stageName}
                  className={`px-3 py-2.5 rounded-2xl border text-xs font-semibold flex items-center gap-2 transition-colors ${
                    isCurrent
                      ? 'bg-[#F0E9FF] border-[#8B5CF6] text-[#472B52]'
                      : isDone
                      ? 'bg-[#E8F8F1] border-[#BCEAD5] text-[#279B70]'
                      : 'bg-[#FAF8FC] border-[#EEE8F2] text-[#766D7D]'
                  }`}
                >
                  {isDone ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : isCurrent ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <span className="w-3.5 h-3.5 rounded-full border border-current inline-block shrink-0" />
                  )}
                  <span className="truncate">{stageName}</span>
                </div>
              );
            })}
          </div>
        </motion.section>
      )}

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!isScanning) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        className={`relative rounded-3xl border-2 border-dashed p-10 sm:p-12 text-center transition-all ${
          isDragging
            ? 'border-[#8B5CF6] bg-[#F0E9FF] scale-[1.01] shadow-md'
            : 'border-[#D8C9F7] bg-[#F0E9FF]/45 hover:bg-[#F0E9FF]/70'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,.webp,.bmp,.gif,.avif,image/jpeg,image/png,image/webp,image/bmp,image/gif,image/avif"
          className="hidden"
          onChange={(e) => {
            handleFilesSelected(e.target.files);
            e.target.value = '';
          }}
        />

        <div className="w-16 h-16 rounded-3xl bg-white text-[#8B5CF6] flex items-center justify-center mx-auto mb-5 shadow-sm">
          <ImagePlus className="w-8 h-8" />
        </div>
        <h2 className="font-display text-2xl sm:text-[28px] font-bold text-[#28202E] mb-2">
          Drop your images here
        </h2>
        <p className="text-base text-[#766D7D] max-w-xl mx-auto mb-6">
          Supports JPG, JPEG, PNG, WEBP, BMP, GIF (first frame), and AVIF • Up to {settings.maxImagesPerScan} images, max 15 MB per file
        </p>

        <button
          type="button"
          disabled={isScanning}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-white border border-[#EEE8F2] text-base font-semibold text-[#472B52] hover:bg-[#FAF8FC] hover:shadow-md disabled:opacity-50 transition-all shadow-sm cursor-pointer"
        >
          <FolderOpen className="w-5 h-5 text-[#8B5CF6]" />
          Browse Images
        </button>

        <div className="mt-5 inline-flex items-center gap-2 text-sm text-[#766D7D]">
          <ShieldCheck className="w-4 h-4 text-[#279B70]" />
          <span>Your images stay yours. All processing happens locally in your browser.</span>
        </div>

        {uploadProgress && (
          <div className="mt-6 max-w-md mx-auto bg-white rounded-2xl p-4 border border-[#EEE8F2] shadow-xs">
            <div className="flex items-center justify-between text-sm font-semibold text-[#472B52] mb-2">
              <span className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#8B5CF6]" />
                Decoding images...
              </span>
              <span>
                {uploadProgress.current} / {uploadProgress.total}
              </span>
            </div>
            <div className="h-2.5 bg-[#FAF8FC] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#8B5CF6] to-[#FF786E] transition-all duration-150"
                style={{
                  width: `${Math.round((uploadProgress.current / uploadProgress.total) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Validation Errors */}
      {validationErrors.length > 0 && (
        <div className="bg-[#FFE8F0]/70 border border-[#FFCCD9] rounded-3xl p-5">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-base font-bold text-[#B92E3A]">
              <AlertTriangle className="w-5 h-5" />
              <span>Skipped Invalid Files ({validationErrors.length})</span>
            </div>
            <button
              type="button"
              onClick={() => setValidationErrors([])}
              className="text-sm font-semibold text-[#B92E3A] hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
          <ul className="space-y-1 text-sm text-[#472B52] max-h-36 overflow-y-auto">
            {validationErrors.map((err, idx) => (
              <li key={`${err.name}-${idx}`}>
                <strong>{err.name}:</strong> {err.reason}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Queue Controls & Selection Toolbar */}
      {uploadedImages.length > 0 && (
        <div className="bg-white border border-[#EEE8F2] rounded-3xl p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <span className="text-sm text-[#766D7D] block">Queued Images</span>
              <span className="font-display text-xl font-bold text-[#28202E]">
                {uploadedImages.length} / {settings.maxImagesPerScan}
              </span>
            </div>
            <div>
              <span className="text-sm text-[#766D7D] block">Total Size</span>
              <span className="font-display text-xl font-bold text-[#28202E]">
                {formatBytes(totalSize)}
              </span>
            </div>
            <div>
              <span className="text-sm text-[#766D7D] block">Threshold</span>
              <span className="font-display text-xl font-bold text-[#8B5CF6]">
                {settings.similarityThreshold}%
              </span>
            </div>
            {duplicateSignatureSet.size > 0 && (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FFF0E8] border border-[#FFD9C2] text-sm font-semibold text-[#B35A24]">
                <AlertTriangle className="w-4 h-4" />
                Duplicate filenames detected
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => selectManyImages(uploadedImages.map((i) => i.id))}
              className="px-4 py-2 rounded-full border border-[#EEE8F2] bg-[#FAF8FC] hover:bg-[#F0E9FF] text-sm font-semibold text-[#472B52] transition-colors cursor-pointer"
            >
              Select All
            </button>
            {selectedImageIds.size > 0 && (
              <>
                <button
                  type="button"
                  onClick={clearSelection}
                  className="px-4 py-2 rounded-full border border-[#EEE8F2] bg-white hover:bg-[#FAF8FC] text-sm font-semibold text-[#766D7D] transition-colors cursor-pointer"
                >
                  Clear Selection ({selectedImageIds.size})
                </button>
                <button
                  type="button"
                  disabled={isScanning}
                  onClick={() => setConfirmRemoveSelectedOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FFE8F0] text-[#B92E3A] hover:bg-[#ffd6e4] text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  Remove Selected
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Pinterest-Inspired Masonry Gallery */}
      {uploadedImages.length > 0 ? (
        <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-5 space-y-5">
          {uploadedImages.map((img, index) => {
            const isDupName = duplicateSignatureSet.has(`${img.name}::${img.size}`);
            const isSelected = selectedImageIds.has(img.id);
            return (
              <motion.div
                key={img.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, delay: Math.min(index * 0.03, 0.3) }}
                className={`break-inside-avoid bg-white border rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-all group ${
                  isSelected
                    ? 'border-[#8B5CF6] ring-2 ring-[#8B5CF6]/30'
                    : 'border-[#EEE8F2]'
                }`}
              >
                <div className="relative overflow-hidden bg-[#FAF8FC]">
                  <img
                    src={img.thumbnailUrl}
                    alt={img.name}
                    className="w-full h-auto block object-cover group-hover:scale-[1.04] transition-transform duration-300"
                  />

                  {/* Subtle hover overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#28202E]/45 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none" />

                  {/* Select Toggle */}
                  <button
                    type="button"
                    onClick={() => toggleImageSelection(img.id)}
                    aria-label={isSelected ? `Deselect ${img.name}` : `Select ${img.name}`}
                    className={`absolute top-3 left-3 w-8 h-8 rounded-full flex items-center justify-center border shadow-sm transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#8B5CF6] border-[#8B5CF6] text-white'
                        : 'bg-white/95 border-[#EEE8F2] text-[#766D7D] opacity-90 group-hover:opacity-100'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                  </button>

                  {/* Floating Actions */}
                  <div className="absolute top-3 right-3 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => setPreviewImage(img)}
                      aria-label={`Preview ${img.name}`}
                      className="w-8 h-8 rounded-full bg-white/95 border border-[#EEE8F2] text-[#28202E] hover:text-[#8B5CF6] flex items-center justify-center shadow-sm cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={isScanning}
                      onClick={() => removeUploadedImage(img.id)}
                      aria-label={`Remove ${img.name}`}
                      className="w-8 h-8 rounded-full bg-white/95 border border-[#EEE8F2] text-[#FF786E] hover:bg-[#FFE8F0] flex items-center justify-center shadow-sm disabled:opacity-40 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {isDupName && (
                    <span className="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-[#FFF0E8]/95 border border-[#FFD9C2] text-[#B35A24] text-xs font-semibold shadow-xs">
                      Duplicate Filename
                    </span>
                  )}
                </div>

                <div className="p-4">
                  <p
                    className="text-base font-semibold text-[#28202E] truncate mb-1"
                    title={img.name}
                  >
                    {img.name}
                  </p>
                  <div className="flex items-center justify-between text-sm text-[#766D7D]">
                    <span>
                      {img.width} × {img.height}
                    </span>
                    <span>
                      {formatBytes(img.size)} • {img.format}
                    </span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-[#EEE8F2] rounded-3xl p-10 text-center shadow-2xs">
          <p className="font-display text-xl font-bold text-[#28202E] mb-1">
            Your Upload Gallery is Empty
          </p>
          <p className="text-base text-[#766D7D]">
            Add at least 2 images above and click Start Analysis to compare them locally.
          </p>
        </div>
      )}

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear all uploaded images?"
        message="This will remove all queued images and any current scan results from memory. Your original files on disk are never touched."
        confirmLabel="Clear All"
        onConfirm={() => {
          clearAllUploaded();
          setConfirmClearOpen(false);
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />

      <ConfirmDialog
        open={confirmRemoveSelectedOpen}
        title="Remove selected images?"
        message={`Remove ${selectedImageIds.size} selected image(s) from the upload queue?`}
        confirmLabel="Remove Selected"
        onConfirm={() => {
          removeImagesFromScan(Array.from(selectedImageIds));
          setConfirmRemoveSelectedOpen(false);
        }}
        onCancel={() => setConfirmRemoveSelectedOpen(false)}
      />

      <ImagePreviewModal
        image={previewImage}
        onClose={() => setPreviewImage(null)}
      />
    </div>
  );
}
