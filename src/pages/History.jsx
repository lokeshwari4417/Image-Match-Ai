import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Calendar,
  FileText,
  History as HistoryIcon,
  ScanSearch,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatBytes, formatDate, formatDuration } from '../utils/formatters.js';
import { ConfirmDialog } from '../components/common/ConfirmDialog.jsx';

export function History() {
  const {
    history,
    selectedHistorySummary,
    setSelectedHistorySummary,
    removeHistoryItem,
    clearAllHistory,
    setActivePage,
  } = useApp();

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl sm:text-[40px] font-extrabold text-[#28202E] tracking-tight">
            Scan History
          </h1>
          <p className="text-base sm:text-[17px] text-[#766D7D] mt-1.5">
            Lightweight local summaries stored in browser localStorage. No image files are ever saved.
          </p>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-[#EEE8F2] bg-white text-[15px] font-semibold text-[#FF786E] hover:bg-[#FFE8F0]/60 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Clear All History
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="bg-white border border-[#EEE8F2] rounded-3xl p-12 text-center shadow-sm">
          <div className="w-16 h-16 rounded-3xl bg-[#F0E9FF] text-[#8B5CF6] flex items-center justify-center mx-auto mb-4">
            <HistoryIcon className="w-8 h-8" />
          </div>
          <h2 className="font-display text-2xl font-bold text-[#28202E] mb-2">
            No Scan History Yet
          </h2>
          <p className="text-base text-[#766D7D] max-w-md mx-auto mb-6">
            Completed scans are summarized here automatically when “Save scan history” is enabled in Settings.
          </p>
          <button
            type="button"
            onClick={() => setActivePage('scanner')}
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#FF786E] hover:bg-[#f2645a] text-white text-base font-semibold shadow-sm transition-all cursor-pointer"
          >
            <ScanSearch className="w-5 h-5" />
            Start New Scan
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            {history.map((entry, idx) => {
              const isSelected = selectedHistorySummary?.id === entry.id;
              return (
                <motion.div
                  key={entry.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: Math.min(idx * 0.04, 0.25) }}
                  className={`bg-white border rounded-3xl p-5 shadow-xs transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    isSelected
                      ? 'border-[#8B5CF6] ring-2 ring-[#8B5CF6]/20'
                      : 'border-[#EEE8F2] hover:border-[#D8C9F7] hover:shadow-sm'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2.5 text-base font-bold text-[#28202E]">
                      <Calendar className="w-4 h-4 text-[#8B5CF6]" />
                      <span>{formatDate(entry.scannedAt)}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-[#766D7D]">
                      <span className="font-semibold text-[#28202E]">
                        {entry.summary?.totalImages || 0} images
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FFE8F0] text-[#B92E3A] font-semibold">
                        {entry.summary?.exactDuplicateCount || 0} exact
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F0E9FF] text-[#472B52] font-semibold">
                        {entry.summary?.similarPairCount || 0} similar pairs
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#E8F8F1] text-[#279B70] font-semibold">
                        {entry.summary?.uniqueCount || 0} unique
                      </span>
                      <span>{formatBytes(entry.summary?.totalSizeBytes || 0)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSelectedHistorySummary(entry)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F0E9FF] hover:bg-[#e5d8ff] text-sm font-semibold text-[#472B52] transition-colors cursor-pointer"
                    >
                      <FileText className="w-4 h-4 text-[#8B5CF6]" />
                      Open Summary
                    </button>
                    <button
                      type="button"
                      onClick={() => removeHistoryItem(entry.id)}
                      aria-label="Delete history entry"
                      className="p-2.5 rounded-full border border-[#EEE8F2] text-[#766D7D] hover:text-[#FF786E] hover:bg-[#FFE8F0]/60 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>

          <div className="bg-white border border-[#EEE8F2] rounded-3xl p-6 shadow-sm h-fit">
            {selectedHistorySummary ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl font-bold text-[#28202E]">
                    Saved Scan Summary
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSelectedHistorySummary(null)}
                    aria-label="Close summary"
                    className="p-1.5 rounded-full text-[#766D7D] hover:bg-[#FAF8FC] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 rounded-2xl bg-[#FFF0E8] border border-[#FFD9C2] flex items-start gap-2.5 text-sm text-[#472B52]">
                  <AlertCircle className="w-5 h-5 text-[#E6A23C] shrink-0 mt-0.5" />
                  <span>
                    Original image files are not stored in history. Re-upload the original files in the Image Scanner to inspect thumbnails or run a new comparison.
                  </span>
                </div>

                <div className="space-y-2.5 text-[15px] border-t border-[#EEE8F2] pt-4">
                  <div className="flex justify-between">
                    <span className="text-[#766D7D]">Date</span>
                    <span className="font-semibold text-[#28202E]">
                      {formatDate(selectedHistorySummary.scannedAt)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#766D7D]">Duration</span>
                    <span className="font-semibold text-[#28202E]">
                      {formatDuration(selectedHistorySummary.durationMs)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#766D7D]">Threshold Used</span>
                    <span className="font-semibold text-[#8B5CF6]">
                      {selectedHistorySummary.thresholdUsed}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#766D7D]">Unique Images</span>
                    <span className="font-bold text-[#279B70]">
                      {selectedHistorySummary.summary?.uniqueCount || 0}
                    </span>
                  </div>
                </div>

                {selectedHistorySummary.exactGroups?.length > 0 && (
                  <div className="border-t border-[#EEE8F2] pt-4">
                    <h3 className="text-sm font-bold text-[#28202E] mb-2">
                      Exact Duplicate Groups
                    </h3>
                    <div className="space-y-2 max-h-44 overflow-y-auto">
                      {selectedHistorySummary.exactGroups.map((g) => (
                        <div
                          key={g.groupNumber}
                          className="p-3 rounded-2xl bg-[#FAF8FC] border border-[#EEE8F2] text-sm"
                        >
                          <div className="font-bold text-[#B92E3A] mb-0.5">
                            Group #{g.groupNumber} ({g.count} files)
                          </div>
                          <div className="text-[#766D7D] truncate">
                            {g.filenames.join(', ')}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedHistorySummary.similarGroups?.length > 0 && (
                  <div className="border-t border-[#EEE8F2] pt-4">
                    <h3 className="text-sm font-bold text-[#28202E] mb-2">
                      Similar Image Groups
                    </h3>
                    <div className="space-y-2 max-h-44 overflow-y-auto">
                      {selectedHistorySummary.similarGroups.map((g) => (
                        <div
                          key={g.groupNumber}
                          className="p-3 rounded-2xl bg-[#FAF8FC] border border-[#EEE8F2] text-sm"
                        >
                          <div className="font-bold text-[#472B52] mb-0.5">
                            Group #{g.groupNumber} ({g.count} files • Avg {g.avgSimilarity}%)
                          </div>
                          <div className="text-[#766D7D] truncate">
                            {g.filenames.join(', ')}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-10">
                <FileText className="w-8 h-8 text-[#8B5CF6] mx-auto mb-3" />
                <p className="text-base text-[#766D7D]">
                  Select any history entry to view its saved summary.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear all scan history?"
        message="This permanently removes all saved scan summaries from your browser's localStorage."
        confirmLabel="Clear History"
        onConfirm={() => {
          clearAllHistory();
          setConfirmClearOpen(false);
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}
