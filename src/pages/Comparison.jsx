import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Columns2,
  Maximize2,
  Minimize2,
  ScanSearch,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { compareImages } from '../services/similarityEngine.js';
import { formatBytes } from '../utils/formatters.js';
import { ClassificationBadge } from '../components/common/ClassificationBadge.jsx';
import { ImagePreviewModal } from '../components/common/ImagePreviewModal.jsx';

export function Comparison() {
  const {
    scanResult,
    comparisonPair,
    setComparisonPair,
    setActivePage,
    settings,
  } = useApp();

  const [zoom, setZoom] = useState(100);
  const [fitToScreen, setFitToScreen] = useState(true);
  const [previewImage, setPreviewImage] = useState(null);

  const images = scanResult?.images || [];

  const imageA = useMemo(
    () => images.find((i) => i.id === comparisonPair.imageAId) || images[0] || null,
    [images, comparisonPair.imageAId]
  );

  const imageB = useMemo(
    () =>
      images.find((i) => i.id === comparisonPair.imageBId) ||
      images.find((i) => i.id !== imageA?.id) ||
      images[0] ||
      null,
    [images, comparisonPair.imageBId, imageA]
  );

  const [urlA, setUrlA] = useState(null);
  const [urlB, setUrlB] = useState(null);

  useEffect(() => {
    if (!imageA?.file) {
      setUrlA(imageA?.thumbnailUrl || null);
      return undefined;
    }
    const url = URL.createObjectURL(imageA.file);
    setUrlA(url);
    return () => URL.revokeObjectURL(url);
  }, [imageA]);

  useEffect(() => {
    if (!imageB?.file) {
      setUrlB(imageB?.thumbnailUrl || null);
      return undefined;
    }
    const url = URL.createObjectURL(imageB.file);
    setUrlB(url);
    return () => URL.revokeObjectURL(url);
  }, [imageB]);

  const metrics = useMemo(() => {
    if (!imageA || !imageB) return null;
    return compareImages(
      imageA,
      imageB,
      scanResult?.thresholdUsed || settings.similarityThreshold
    );
  }, [imageA, imageB, scanResult?.thresholdUsed, settings.similarityThreshold]);

  if (!scanResult || images.length < 2) {
    return (
      <div className="bg-white border border-[#EEE8F2] rounded-3xl p-12 text-center shadow-sm">
        <div className="w-16 h-16 rounded-3xl bg-[#F0E9FF] text-[#8B5CF6] flex items-center justify-center mx-auto mb-4">
          <Columns2 className="w-8 h-8" />
        </div>
        <h1 className="font-display text-3xl font-bold text-[#28202E] mb-2">
          Image Comparison Workspace
        </h1>
        <p className="text-base text-[#766D7D] max-w-md mx-auto mb-6">
          Scan at least 2 images in the Image Scanner to inspect them side-by-side with SHA-256, pHash, and dHash metrics.
        </p>
        <button
          type="button"
          onClick={() => setActivePage('scanner')}
          className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#FF786E] hover:bg-[#f2645a] text-white text-base font-semibold shadow-sm transition-all cursor-pointer"
        >
          <ScanSearch className="w-5 h-5" />
          Open Image Scanner
        </button>
      </div>
    );
  }

  const handleSwap = () => {
    if (!imageA || !imageB) return;
    setComparisonPair({ imageAId: imageB.id, imageBId: imageA.id });
  };

  return (
    <div className="space-y-7">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => setActivePage('results')}
            aria-label="Back to results"
            className="p-3 rounded-full border border-[#EEE8F2] bg-white text-[#28202E] hover:bg-[#F0E9FF] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="font-display text-3xl sm:text-[38px] font-extrabold text-[#28202E] tracking-tight">
              Image Comparison
            </h1>
            <p className="text-base text-[#766D7D]">
              Side-by-side visual inspection and Hamming distance metrics
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleSwap}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#EEE8F2] bg-white text-[15px] font-semibold text-[#472B52] hover:bg-[#F0E9FF] transition-colors cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4 text-[#8B5CF6]" />
            Swap Images
          </button>

          <div className="inline-flex items-center rounded-full border border-[#EEE8F2] bg-white p-1">
            <button
              type="button"
              onClick={() => {
                setFitToScreen(false);
                setZoom((z) => Math.max(50, z - 25));
              }}
              aria-label="Zoom out"
              className="p-2 rounded-full text-[#28202E] hover:bg-[#FAF8FC] cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="px-3 text-sm font-bold text-[#28202E] min-w-[54px] text-center">
              {fitToScreen ? 'Fit' : `${zoom}%`}
            </span>
            <button
              type="button"
              onClick={() => {
                setFitToScreen(false);
                setZoom((z) => Math.min(200, z + 25));
              }}
              aria-label="Zoom in"
              className="p-2 rounded-full text-[#28202E] hover:bg-[#FAF8FC] cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setFitToScreen(true);
                setZoom(100);
              }}
              title="Fit to screen"
              className="px-3 py-1.5 rounded-full text-sm font-semibold text-[#8B5CF6] hover:bg-[#F0E9FF] cursor-pointer"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActivePage('results')}
            className="px-5 py-2.5 rounded-full border border-[#EEE8F2] bg-white text-[15px] font-semibold text-[#766D7D] hover:text-[#28202E] cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>

      {/* Prominent Similarity & Hash Metrics Bar */}
      {metrics && (
        <section className="bg-white border border-[#EEE8F2] rounded-3xl p-6 shadow-sm">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-5 items-center">
            <div className="bg-[#F0E9FF]/70 rounded-2xl p-4 text-center">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#472B52] block mb-1">
                Similarity Score
              </span>
              <span className="font-display text-4xl font-extrabold bg-gradient-to-r from-[#8B5CF6] to-[#FF786E] bg-clip-text text-transparent">
                {metrics.combinedSimilarity}%
              </span>
            </div>

            <div>
              <span className="text-sm font-medium text-[#766D7D] block mb-1.5">
                Classification
              </span>
              <ClassificationBadge classification={metrics.classification} />
            </div>

            <div>
              <span className="text-sm font-medium text-[#766D7D] block mb-1">
                SHA-256 Status
              </span>
              <span
                className={`text-base font-bold ${
                  metrics.exactMatch ? 'text-[#FF786E]' : 'text-[#28202E]'
                }`}
              >
                {metrics.exactMatch ? 'Identical Bytes' : 'Different Bytes'}
              </span>
            </div>

            <div>
              <span className="text-sm font-medium text-[#766D7D] block mb-1">
                pHash Distance
              </span>
              <span className="text-base font-bold text-[#28202E]">
                {metrics.pHashDistance} / 64{' '}
                <span className="text-sm font-normal text-[#766D7D]">
                  ({metrics.pHashSimilarity}%)
                </span>
              </span>
            </div>

            <div>
              <span className="text-sm font-medium text-[#766D7D] block mb-1">
                dHash Distance
              </span>
              <span className="text-base font-bold text-[#28202E]">
                {metrics.dHashDistance} / 64{' '}
                <span className="text-sm font-normal text-[#766D7D]">
                  ({metrics.dHashSimilarity}%)
                </span>
              </span>
            </div>

            <div className="text-sm text-[#766D7D] leading-snug">
              Scores reflect algorithmic visual similarity, not semantic identity.
            </div>
          </div>
        </section>
      )}

      {/* Side-by-Side Comparison Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ComparisonPane
          label="Image A"
          pillBg="bg-[#472B52]"
          image={imageA}
          imageUrl={urlA}
          images={images}
          selectedId={imageA?.id}
          onSelect={(id) =>
            setComparisonPair((prev) => ({ ...prev, imageAId: id }))
          }
          fitToScreen={fitToScreen}
          zoom={zoom}
          onFullPreview={() => setPreviewImage(imageA)}
        />

        <ComparisonPane
          label="Image B"
          pillBg="bg-[#8B5CF6]"
          image={imageB}
          imageUrl={urlB}
          images={images}
          selectedId={imageB?.id}
          onSelect={(id) =>
            setComparisonPair((prev) => ({ ...prev, imageBId: id }))
          }
          fitToScreen={fitToScreen}
          zoom={zoom}
          onFullPreview={() => setPreviewImage(imageB)}
        />
      </div>

      <ImagePreviewModal
        image={previewImage}
        onClose={() => setPreviewImage(null)}
      />
    </div>
  );
}

function ComparisonPane({
  label,
  pillBg,
  image,
  imageUrl,
  images,
  selectedId,
  onSelect,
  fitToScreen,
  zoom,
  onFullPreview,
}) {
  return (
    <div className="bg-white border border-[#EEE8F2] rounded-3xl overflow-hidden shadow-sm flex flex-col">
      <div className="px-5 py-4 border-b border-[#EEE8F2] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span className={`px-3 py-1 rounded-full ${pillBg} text-white text-xs font-bold shrink-0`}>
            {label}
          </span>
          <select
            value={selectedId || ''}
            onChange={(e) => onSelect(e.target.value)}
            aria-label={`Select ${label}`}
            className="flex-1 min-w-0 px-3.5 py-2 rounded-full border border-[#EEE8F2] text-sm font-semibold text-[#28202E] bg-[#FAF8FC] focus:outline-none focus:border-[#8B5CF6]"
          >
            {images.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} ({item.width}×{item.height})
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={onFullPreview}
          title="Full-size preview"
          aria-label={`Full-size preview ${label}`}
          className="p-2 rounded-full border border-[#EEE8F2] text-[#766D7D] hover:text-[#8B5CF6] hover:bg-[#F0E9FF] shrink-0 transition-colors cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      <div className="h-[420px] bg-[#FAF8FC] flex items-center justify-center overflow-auto p-5">
        {imageUrl && (
          <img
            src={imageUrl}
            alt={image?.name || label}
            style={
              fitToScreen
                ? { maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }
                : { width: `${zoom}%`, height: 'auto', objectFit: 'contain' }
            }
            className="rounded-2xl shadow-sm transition-all duration-150"
          />
        )}
      </div>

      {image && (
        <div className="px-5 py-4 border-t border-[#EEE8F2] bg-white grid grid-cols-3 gap-3 text-sm">
          <div>
            <span className="text-[#766D7D] block text-xs">Dimensions</span>
            <span className="font-bold text-[#28202E]">
              {image.width} × {image.height}
            </span>
          </div>
          <div>
            <span className="text-[#766D7D] block text-xs">File Size</span>
            <span className="font-bold text-[#28202E]">
              {formatBytes(image.size)}
            </span>
          </div>
          <div>
            <span className="text-[#766D7D] block text-xs">Format</span>
            <span className="font-bold text-[#28202E]">{image.format}</span>
          </div>
        </div>
      )}
    </div>
  );
}
