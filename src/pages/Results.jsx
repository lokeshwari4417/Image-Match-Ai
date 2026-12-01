import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Archive,
  Check,
  ChevronDown,
  ChevronRight,
  Columns2,
  Download,
  Eye,
  FileDown,
  Layers,
  ScanSearch,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { CLASSIFICATION } from '../constants/config.js';
import { formatBytes, formatDuration } from '../utils/formatters.js';
import { ClassificationBadge } from '../components/common/ClassificationBadge.jsx';
import { ImagePreviewModal } from '../components/common/ImagePreviewModal.jsx';
import { ConfirmDialog } from '../components/common/ConfirmDialog.jsx';
import { AnimatedCounter } from '../components/common/AnimatedCounter.jsx';
import { generatePDFReport } from '../services/reportGenerator.js';
import { downloadImagesAsZip, downloadSingleImage } from '../services/downloadService.js';

const TABS = [
  { id: 'all', label: 'All Images' },
  { id: 'exact', label: 'Exact Duplicates' },
  { id: 'similar', label: 'Similar Images' },
  { id: 'unique', label: 'Unique Images' },
];

export function Results() {
  const {
    scanResult,
    setActivePage,
    openComparison,
    selectedImageIds,
    toggleImageSelection,
    selectManyImages,
    clearSelection,
    removeImagesFromScan,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [classificationFilter, setClassificationFilter] = useState('all');
  const [sortBy, setSortBy] = useState('highest');
  const [expandedGroups, setExpandedGroups] = useState(() => new Set(['exact-1', 'similar-1']));
  const [previewImage, setPreviewImage] = useState(null);
  const [confirmRemoveIds, setConfirmRemoveIds] = useState(null);

  const toggleGroup = (groupId) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
  };

  const filteredImages = useMemo(() => {
    if (!scanResult?.images) return [];

    let list = [...scanResult.images];

    if (activeTab === 'exact') {
      list = list.filter((i) => i.classification === CLASSIFICATION.EXACT_DUPLICATE);
    } else if (activeTab === 'similar') {
      list = list.filter(
        (i) =>
          i.classification === CLASSIFICATION.VERY_SIMILAR ||
          i.classification === CLASSIFICATION.POTENTIALLY_SIMILAR ||
          i.inSimilarGroup
      );
    } else if (activeTab === 'unique') {
      list = list.filter((i) => i.classification === CLASSIFICATION.UNIQUE);
    }

    if (classificationFilter !== 'all') {
      list = list.filter((i) => i.classification === classificationFilter);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter((i) => i.name.toLowerCase().includes(q));
    }

    list.sort((a, b) => {
      if (sortBy === 'highest') return b.bestSimilarity - a.bestSimilarity;
      if (sortBy === 'lowest') return a.bestSimilarity - b.bestSimilarity;
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'size') return b.size - a.size;
      return 0;
    });

    return list;
  }, [scanResult, activeTab, classificationFilter, searchQuery, sortBy]);

  if (!scanResult) {
    return (
      <div className="bg-white border border-[#EEE8F2] rounded-3xl p-12 text-center shadow-sm">
        <div className="w-16 h-16 rounded-3xl bg-[#F0E9FF] text-[#8B5CF6] flex items-center justify-center mx-auto mb-4">
          <Layers className="w-8 h-8" />
        </div>
        <h1 className="font-display text-3xl font-bold text-[#28202E] mb-2">
          No Analysis Results Yet
        </h1>
        <p className="text-base text-[#766D7D] max-w-md mx-auto mb-6">
          Upload images in the Image Scanner and click Start Analysis to explore duplicate groups, similarity scores, and PDF reports.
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

  const { summary, exactGroups, similarGroups } = scanResult;

  const handleExportPDF = () => {
    try {
      generatePDFReport(scanResult);
      showToast('PDF report downloaded successfully.', 'success');
    } catch (err) {
      showToast(err?.message || 'Failed to generate PDF.', 'error');
    }
  };

  const handleDownloadGroupZip = async (group) => {
    const label = group.type === 'exact' ? 'Exact' : 'Similar';
    try {
      await downloadImagesAsZip(
        group.images,
        `ImageMatch-${label}-Group-${group.groupNumber}.zip`
      );
      showToast(`Downloaded ${group.images.length} image(s) from ${label} Group #${group.groupNumber}.`, 'success');
    } catch (err) {
      showToast(err?.message || 'ZIP export failed.', 'error');
    }
  };

  const handleDownloadSelectedZip = async () => {
    const selected = scanResult.images.filter((i) => selectedImageIds.has(i.id));
    try {
      await downloadImagesAsZip(selected, 'ImageMatch-AI-Selected.zip');
      showToast(`Downloaded ${selected.length} image(s) as ZIP.`, 'success');
    } catch (err) {
      showToast(err?.message || 'ZIP export failed.', 'error');
    }
  };

  const showExactGroups = activeTab === 'all' || activeTab === 'exact';
  const showSimilarGroups = activeTab === 'all' || activeTab === 'similar';

  return (
    <div className="space-y-8">
      {/* Header & Export */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl sm:text-[40px] font-extrabold text-[#28202E] tracking-tight leading-tight">
            Analysis Results
          </h1>
          <p className="text-base text-[#766D7D] mt-1.5">
            Completed in {formatDuration(scanResult.durationMs)} • Threshold: {scanResult.thresholdUsed}% • {formatBytes(summary.reclaimableBytes)} reclaimable
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportPDF}
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#8B5CF6] hover:bg-[#7c4aed] text-white text-base font-semibold shadow-sm hover:shadow-md active:scale-98 transition-all cursor-pointer"
          >
            <FileDown className="w-5 h-5" />
            Export PDF Report
          </button>
          <button
            type="button"
            onClick={() => setActivePage('scanner')}
            className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full border border-[#EEE8F2] bg-white hover:bg-[#FAF8FC] text-base font-semibold text-[#472B52] transition-colors cursor-pointer"
          >
            New Scan
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard label="Total Scanned" value={summary.totalImages} bg="bg-[#F0E9FF]/55" text="text-[#472B52]" />
        <SummaryCard label="Exact Duplicates" value={summary.exactDuplicateCount} bg="bg-[#FFE8F0]/75" text="text-[#B92E3A]" />
        <SummaryCard label="Similar Pairs" value={summary.similarPairCount} bg="bg-[#FFF0E8]/80" text="text-[#B35A24]" />
        <SummaryCard label="Unique Images" value={summary.uniqueCount} bg="bg-[#E8F8F1]/80" text="text-[#279B70]" />
      </div>

      {/* Bulk Selection Bar */}
      <AnimatePresence>
        {selectedImageIds.size > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="bg-[#472B52] text-white rounded-3xl px-6 py-4 flex flex-wrap items-center justify-between gap-3 shadow-md"
          >
            <span className="text-base font-semibold">
              {selectedImageIds.size} image(s) selected
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleDownloadSelectedZip}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#8B5CF6] hover:bg-[#7c4aed] text-sm font-semibold transition-colors cursor-pointer"
              >
                <Archive className="w-4 h-4" />
                Download ZIP
              </button>
              <button
                type="button"
                onClick={() => setConfirmRemoveIds(Array.from(selectedImageIds))}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FF786E] hover:bg-[#f2645a] text-sm font-semibold transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Remove from Scan
              </button>
              <button
                type="button"
                onClick={clearSelection}
                className="px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 text-sm font-semibold transition-colors cursor-pointer"
              >
                Deselect All
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Animated Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-[#EEE8F2] rounded-full shadow-2xs">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative px-5 py-2.5 rounded-full text-[15px] font-semibold transition-colors cursor-pointer ${
                isActive ? 'text-white' : 'text-[#766D7D] hover:text-[#28202E]'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="activeResultTab"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  className="absolute inset-0 bg-[#472B52] rounded-full"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Duplicate & Similar Groups */}
      {(showExactGroups && exactGroups.length > 0) ||
      (showSimilarGroups && similarGroups.length > 0) ? (
        <section className="space-y-4">
          <h2 className="font-display text-[26px] font-bold text-[#28202E]">
            Grouped Matches
          </h2>

          {showExactGroups &&
            exactGroups.map((group) => (
              <GroupCard
                key={group.id}
                group={group}
                expanded={expandedGroups.has(group.id)}
                onToggle={() => toggleGroup(group.id)}
                onSelectAll={() => selectManyImages(group.images.map((i) => i.id))}
                onDownloadZip={() => handleDownloadGroupZip(group)}
                onComparePair={() =>
                  openComparison(group.images[0].id, group.images[1].id)
                }
                onPreview={setPreviewImage}
              />
            ))}

          {showSimilarGroups &&
            similarGroups.map((group) => (
              <GroupCard
                key={group.id}
                group={group}
                expanded={expandedGroups.has(group.id)}
                onToggle={() => toggleGroup(group.id)}
                onSelectAll={() => selectManyImages(group.images.map((i) => i.id))}
                onDownloadZip={() => handleDownloadGroupZip(group)}
                onComparePair={() =>
                  openComparison(group.images[0].id, group.images[1].id)
                }
                onPreview={setPreviewImage}
              />
            ))}
        </section>
      ) : null}

      {/* Search, Filter & Sort */}
      <section className="bg-white border border-[#EEE8F2] rounded-3xl p-4 sm:p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-5 h-5 text-[#766D7D] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search images by filename..."
            aria-label="Search images by filename"
            className="w-full pl-11 pr-4 py-2.5 rounded-full border border-[#EEE8F2] bg-[#FAF8FC] text-[15px] text-[#28202E] placeholder:text-[#766D7D] focus:outline-none focus:border-[#8B5CF6] focus:bg-white transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={classificationFilter}
            onChange={(e) => setClassificationFilter(e.target.value)}
            aria-label="Filter by classification"
            className="px-4 py-2.5 rounded-full border border-[#EEE8F2] bg-[#FAF8FC] text-[15px] font-semibold text-[#28202E] focus:outline-none focus:border-[#8B5CF6] cursor-pointer"
          >
            <option value="all">All Classifications</option>
            <option value={CLASSIFICATION.EXACT_DUPLICATE}>Exact Duplicates</option>
            <option value={CLASSIFICATION.VERY_SIMILAR}>Very Similar</option>
            <option value={CLASSIFICATION.POTENTIALLY_SIMILAR}>Potentially Similar</option>
            <option value={CLASSIFICATION.UNIQUE}>Unique Images</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort results"
            className="px-4 py-2.5 rounded-full border border-[#EEE8F2] bg-[#FAF8FC] text-[15px] font-semibold text-[#28202E] focus:outline-none focus:border-[#8B5CF6] cursor-pointer"
          >
            <option value="highest">Sort: Highest Similarity</option>
            <option value="lowest">Sort: Lowest Similarity</option>
            <option value="name">Sort: Filename (A–Z)</option>
            <option value="size">Sort: File Size</option>
          </select>
        </div>
      </section>

      {/* Pinterest-Style Masonry Results Grid */}
      {filteredImages.length === 0 ? (
        <div className="bg-white border border-[#EEE8F2] rounded-3xl p-10 text-center">
          <p className="font-display text-xl font-bold text-[#28202E]">
            No images match the current filter.
          </p>
        </div>
      ) : (
        <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-5 space-y-5">
          {filteredImages.map((img, index) => {
            const isSelected = selectedImageIds.has(img.id);
            const simBarColor =
              img.classification === CLASSIFICATION.EXACT_DUPLICATE
                ? 'bg-[#FF786E]'
                : img.classification === CLASSIFICATION.VERY_SIMILAR
                ? 'bg-[#8B5CF6]'
                : img.classification === CLASSIFICATION.POTENTIALLY_SIMILAR
                ? 'bg-[#E6A23C]'
                : 'bg-[#279B70]';

            return (
              <motion.div
                key={img.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: Math.min(index * 0.03, 0.3) }}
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

                  <div className="absolute inset-0 bg-gradient-to-t from-[#28202E]/55 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none" />

                  {/* Select Button */}
                  <button
                    type="button"
                    onClick={() => toggleImageSelection(img.id)}
                    aria-label={isSelected ? `Deselect ${img.name}` : `Select ${img.name}`}
                    className={`absolute top-3 left-3 w-8 h-8 rounded-full flex items-center justify-center border shadow-sm transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#8B5CF6] border-[#8B5CF6] text-white'
                        : 'bg-white/95 border-[#EEE8F2] text-[#766D7D]'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                  </button>

                  {/* Classification Pill */}
                  <div className="absolute top-3 right-3">
                    <ClassificationBadge classification={img.classification} />
                  </div>

                  {/* Floating Compare Button on Hover */}
                  {img.bestMatchId && (
                    <button
                      type="button"
                      onClick={() => openComparison(img.id, img.bestMatchId)}
                      className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0 transition-all inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#472B52] text-sm font-semibold shadow-md hover:bg-[#F0E9FF] cursor-pointer"
                    >
                      <Columns2 className="w-4 h-4 text-[#8B5CF6]" />
                      Compare
                    </button>
                  )}
                </div>

                <div className="p-4 space-y-3">
                  <div>
                    <p
                      className="text-base font-bold text-[#28202E] truncate"
                      title={img.name}
                    >
                      {img.name}
                    </p>
                    <p className="text-sm text-[#766D7D]">
                      {img.width} × {img.height} • {formatBytes(img.size)} • {img.format}
                    </p>
                  </div>

                  {/* Visual Similarity Indicator */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-[#766D7D] font-medium">Similarity</span>
                      <span className="font-bold text-[#28202E]">
                        {img.bestSimilarity > 0 ? `${img.bestSimilarity}%` : 'Unique'}
                      </span>
                    </div>
                    <div className="h-2 bg-[#FAF8FC] rounded-full overflow-hidden border border-[#EEE8F2]">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${simBarColor}`}
                        style={{
                          width: `${img.bestSimilarity > 0 ? img.bestSimilarity : 100}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setPreviewImage(img)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-full border border-[#EEE8F2] bg-[#FAF8FC] hover:bg-[#F0E9FF] text-sm font-semibold text-[#472B52] transition-colors cursor-pointer"
                    >
                      <Eye className="w-4 h-4" />
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadSingleImage(img)}
                      title="Download image"
                      aria-label={`Download ${img.name}`}
                      className="p-2 rounded-full border border-[#EEE8F2] text-[#766D7D] hover:text-[#28202E] hover:bg-[#FAF8FC] cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRemoveIds([img.id])}
                      title="Remove from scan"
                      aria-label={`Remove ${img.name}`}
                      className="p-2 rounded-full border border-[#EEE8F2] text-[#766D7D] hover:text-[#FF786E] hover:bg-[#FFE8F0]/60 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      <ImagePreviewModal
        image={previewImage}
        onClose={() => setPreviewImage(null)}
      />

      <ConfirmDialog
        open={Boolean(confirmRemoveIds)}
        title="Remove image(s) from scan?"
        message={`This removes ${confirmRemoveIds?.length || 0} selected image(s) from the current analysis results. Your original files on disk remain untouched.`}
        confirmLabel="Remove"
        onConfirm={() => {
          removeImagesFromScan(confirmRemoveIds);
          setConfirmRemoveIds(null);
        }}
        onCancel={() => setConfirmRemoveIds(null)}
      />
    </div>
  );
}

function SummaryCard({ label, value, bg, text }) {
  return (
    <div className={`${bg} border border-[#EEE8F2] rounded-3xl p-5 shadow-2xs`}>
      <div className="text-sm font-semibold text-[#766D7D] mb-1">{label}</div>
      <div className={`font-display text-4xl font-extrabold ${text}`}>
        <AnimatedCounter value={value} />
      </div>
    </div>
  );
}

function GroupCard({
  group,
  expanded,
  onToggle,
  onSelectAll,
  onDownloadZip,
  onComparePair,
  onPreview,
}) {
  const isExact = group.type === 'exact';

  return (
    <div className="bg-white border border-[#EEE8F2] rounded-3xl overflow-hidden shadow-xs">
      <div
        onClick={onToggle}
        className="px-6 py-4 flex flex-wrap items-center justify-between gap-3 cursor-pointer hover:bg-[#FAF8FC] transition-colors"
      >
        <div className="flex flex-wrap items-center gap-3">
          {expanded ? (
            <ChevronDown className="w-5 h-5 text-[#766D7D]" />
          ) : (
            <ChevronRight className="w-5 h-5 text-[#766D7D]" />
          )}
          <span
            className={`px-3.5 py-1 rounded-full text-sm font-bold border ${
              isExact
                ? 'bg-[#FFE8F0] text-[#B92E3A] border-[#FFCCD9]'
                : 'bg-[#F0E9FF] text-[#472B52] border-[#DFD1FF]'
            }`}
          >
            {isExact
              ? `Exact Group #${group.groupNumber}`
              : `Similar Group #${group.groupNumber}`}
          </span>
          <span className="text-base font-bold text-[#28202E]">
            {group.images.length} matching images
          </span>
          <span className="text-sm text-[#766D7D]">
            {isExact
              ? '• 100% SHA-256 identical'
              : `• Avg ${group.avgSimilarity}% visual similarity`}
          </span>
        </div>

        <div
          className="flex items-center gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onComparePair}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F0E9FF] text-[#472B52] text-sm font-semibold hover:bg-[#e5d8ff] transition-colors cursor-pointer"
          >
            <Columns2 className="w-4 h-4 text-[#8B5CF6]" />
            Compare
          </button>
          <button
            type="button"
            onClick={onSelectAll}
            className="px-4 py-2 rounded-full border border-[#EEE8F2] text-sm font-semibold text-[#28202E] hover:bg-[#FAF8FC] transition-colors cursor-pointer"
          >
            Select All
          </button>
          <button
            type="button"
            onClick={onDownloadZip}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#EEE8F2] text-sm font-semibold text-[#28202E] hover:bg-[#FAF8FC] transition-colors cursor-pointer"
          >
            <Archive className="w-4 h-4" />
            ZIP
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="px-6 pb-5 pt-3 border-t border-[#EEE8F2] bg-[#FAF8FC] grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
              {group.images.map((img) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => onPreview(img)}
                  className="text-left bg-white border border-[#EEE8F2] rounded-2xl p-2.5 hover:border-[#8B5CF6] hover:shadow-sm transition-all cursor-pointer group"
                >
                  <div className="h-28 bg-[#FAF8FC] rounded-xl flex items-center justify-center overflow-hidden mb-2">
                    <img
                      src={img.thumbnailUrl}
                      alt={img.name}
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <p className="text-sm font-semibold text-[#28202E] truncate" title={img.name}>
                    {img.name}
                  </p>
                  <p className="text-xs text-[#766D7D]">
                    {img.width}×{img.height} • {formatBytes(img.size)}
                  </p>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
