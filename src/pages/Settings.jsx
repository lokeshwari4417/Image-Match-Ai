import React, { useState } from 'react';
import { RotateCcw, ShieldCheck, Sliders, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { ConfirmDialog } from '../components/common/ConfirmDialog.jsx';

export function Settings() {
  const {
    settings,
    updateSettings,
    resetAllSettings,
    clearAllHistory,
    setActivePage,
    showToast,
  } = useApp();

  const [confirmClearHistory, setConfirmClearHistory] = useState(false);

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="font-display text-4xl sm:text-[40px] font-extrabold text-[#28202E] tracking-tight">
          Settings
        </h1>
        <p className="text-base sm:text-[17px] text-[#766D7D] mt-1.5">
          Configure algorithmic similarity thresholds, scan limits, and local storage preferences.
        </p>
      </div>

      {/* Detection Preferences */}
      <section className="bg-white border border-[#EEE8F2] rounded-3xl p-7 shadow-sm space-y-7">
        <div className="flex items-center gap-3 border-b border-[#EEE8F2] pb-4">
          <div className="w-10 h-10 rounded-2xl bg-[#F0E9FF] text-[#8B5CF6] flex items-center justify-center">
            <Sliders className="w-5 h-5" />
          </div>
          <h2 className="font-display text-[22px] font-bold text-[#28202E]">
            Detection &amp; Scan Preferences
          </h2>
        </div>

        {/* Similarity Threshold */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label
              htmlFor="threshold-range"
              className="text-base font-bold text-[#28202E]"
            >
              Visual Similarity Threshold
            </label>
            <span className="px-3.5 py-1 rounded-full bg-[#F0E9FF] text-[#472B52] text-sm font-bold">
              {settings.similarityThreshold}%
            </span>
          </div>
          <input
            id="threshold-range"
            type="range"
            min={55}
            max={98}
            step={1}
            value={settings.similarityThreshold}
            onChange={(e) =>
              updateSettings({ similarityThreshold: Number(e.target.value) })
            }
            className="w-full accent-[#8B5CF6] cursor-pointer h-2"
          />
          <p className="text-sm text-[#766D7D] mt-2">
            Pairs scoring at or above {settings.similarityThreshold}% combined pHash/dHash similarity are grouped as visually similar.
          </p>
        </div>

        {/* Max Images Per Scan */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label
              htmlFor="max-images-range"
              className="text-base font-bold text-[#28202E]"
            >
              Maximum Images per Scan
            </label>
            <span className="px-3.5 py-1 rounded-full bg-[#FFF0E8] text-[#B35A24] text-sm font-bold">
              {settings.maxImagesPerScan} images
            </span>
          </div>
          <input
            id="max-images-range"
            type="range"
            min={5}
            max={50}
            step={5}
            value={settings.maxImagesPerScan}
            onChange={(e) =>
              updateSettings({ maxImagesPerScan: Number(e.target.value) })
            }
            className="w-full accent-[#FF786E] cursor-pointer h-2"
          />
          <p className="text-sm text-[#766D7D] mt-2">
            Capped at 50 images per batch to keep browser memory usage fast and responsive.
          </p>
        </div>

        {/* Toggles */}
        <div className="space-y-5 pt-4 border-t border-[#EEE8F2]">
          <ToggleRow
            id="auto-scan-toggle"
            label="Automatic scan on upload"
            description="Automatically start image analysis immediately after 2 or more valid images are added."
            checked={settings.autoScan}
            onChange={(checked) => updateSettings({ autoScan: checked })}
          />
          <ToggleRow
            id="save-history-toggle"
            label="Save lightweight scan history"
            description="Store scan dates, counts, and filenames in browser localStorage. Image bytes are never saved."
            checked={settings.saveHistory}
            onChange={(checked) => updateSettings({ saveHistory: checked })}
          />
        </div>
      </section>

      {/* Data & Storage Controls */}
      <section className="bg-white border border-[#EEE8F2] rounded-3xl p-7 shadow-sm space-y-4">
        <h2 className="font-display text-[22px] font-bold text-[#28202E]">
          Local Data Management
        </h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setConfirmClearHistory(true)}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-[#EEE8F2] bg-white text-[15px] font-semibold text-[#FF786E] hover:bg-[#FFE8F0]/60 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Clear Scan History
          </button>

          <button
            type="button"
            onClick={resetAllSettings}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-[#EEE8F2] bg-[#FAF8FC] text-[15px] font-semibold text-[#472B52] hover:bg-[#F0E9FF] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Settings to Defaults
          </button>
        </div>
      </section>

      {/* Privacy & About Summary */}
      <section className="bg-[#F0E9FF]/70 border border-[#DFD1FF] rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-lg font-bold text-[#472B52]">
            <ShieldCheck className="w-5 h-5 text-[#279B70]" />
            Privacy-First Architecture
          </div>
          <p className="text-[15px] text-[#766D7D]">
            Your images stay yours. All image comparisons happen locally in your browser.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActivePage('about')}
          className="px-5 py-2.5 rounded-full bg-white border border-[#EEE8F2] text-sm font-semibold text-[#472B52] hover:bg-[#FAF8FC] shrink-0 cursor-pointer"
        >
          Read More
        </button>
      </section>

      <ConfirmDialog
        open={confirmClearHistory}
        title="Clear saved scan history?"
        message="This will delete all saved scan summaries from localStorage."
        confirmLabel="Clear History"
        onConfirm={() => {
          clearAllHistory();
          setConfirmClearHistory(false);
          showToast('Scan history cleared.', 'info');
        }}
        onCancel={() => setConfirmClearHistory(false)}
      />
    </div>
  );
}

function ToggleRow({ id, label, description, checked, onChange }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <label htmlFor={id} className="text-base font-bold text-[#28202E] cursor-pointer">
          {label}
        </label>
        <p className="text-sm text-[#766D7D] mt-0.5">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
          checked ? 'bg-[#8B5CF6]' : 'bg-[#DCD1E8]'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-6 w-6 rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}
