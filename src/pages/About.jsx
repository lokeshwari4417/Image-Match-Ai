import React from 'react';
import { Cpu, Fingerprint, Lock, ScanSearch, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

export function About() {
  const { setActivePage } = useApp();

  return (
    <div className="max-w-4xl space-y-8">
      <div className="bg-white border border-[#EEE8F2] rounded-3xl p-8 sm:p-10 shadow-sm">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#F0E9FF] text-[#472B52] text-sm font-semibold mb-4">
          <ShieldCheck className="w-4 h-4 text-[#8B5CF6]" />
          About ImageMatch AI
        </div>
        <h1 className="font-display text-4xl sm:text-[42px] font-extrabold text-[#28202E] tracking-tight leading-tight mb-3">
          Intelligent Duplicate &amp; Similar Image Detection
        </h1>
        <p className="text-base sm:text-[18px] text-[#766D7D] leading-relaxed">
          ImageMatch AI is a privacy-first, browser-side computer vision platform built with React, HTML5 Canvas, Web Workers, and the Web Crypto API. It identifies exact duplicates, resized copies, compressed variants, and visually similar images without ever uploading your files.
        </p>
      </div>

      {/* Highlighted Privacy Banner */}
      <div className="bg-gradient-to-r from-[#F0E9FF] via-[#FAF8FC] to-[#FFF0E8] border border-[#EEE8F2] rounded-3xl p-7 flex flex-col sm:flex-row sm:items-center gap-5 shadow-xs">
        <div className="w-14 h-14 rounded-2xl bg-white text-[#279B70] flex items-center justify-center shrink-0 shadow-xs">
          <Lock className="w-7 h-7" />
        </div>
        <div>
          <h2 className="font-display text-2xl font-bold text-[#28202E] mb-1">
            Your images stay yours. All image comparisons happen locally in your browser.
          </h2>
          <p className="text-base text-[#766D7D]">
            There is no backend server, no database, and no external AI API. Your photos never leave your device.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <InfoCard
          icon={Fingerprint}
          accent="bg-[#FFE8F0] text-[#FF786E]"
          title="SHA-256 Exact Duplicates"
          description="Uses the browser's Web Crypto API (crypto.subtle.digest) to hash raw file bytes. Files with identical SHA-256 digests are classified as 100% exact duplicates, even when renamed."
        />
        <InfoCard
          icon={Cpu}
          accent="bg-[#F0E9FF] text-[#8B5CF6]"
          title="Perceptual Hashing (2D-DCT pHash)"
          description="Resizes each image to 32×32 grayscale, computes a separable 2D Discrete Cosine Transform, extracts the 8×8 low-frequency coefficients, and thresholds against the AC median to form a 64-bit structural fingerprint."
        />
        <InfoCard
          icon={ScanSearch}
          accent="bg-[#FFF0E8] text-[#E6A23C]"
          title="Difference Hashing (dHash)"
          description="Resizes each image to 9×8 grayscale and compares adjacent horizontal pixel intensities to produce a 64-bit gradient hash, providing fast resilience against resizing and re-compression."
        />
        <InfoCard
          icon={ShieldCheck}
          accent="bg-[#E8F8F1] text-[#279B70]"
          title="Browser-Side Processing"
          description="All decoding, resizing, hashing, pairwise Hamming distance comparison, and PDF/ZIP export run locally using Web Workers and OffscreenCanvas."
        />
      </div>

      <div className="bg-white border border-[#EEE8F2] rounded-3xl p-7 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-sm text-[#766D7D] leading-relaxed max-w-2xl">
          Similarity percentages are computed from 64-bit Hamming distances using (1 − Hamming Distance / 64) × 100. Scores represent algorithmic visual similarity, not semantic object identity.
        </p>
        <button
          type="button"
          onClick={() => setActivePage('scanner')}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FF786E] hover:bg-[#f2645a] text-white text-base font-semibold shrink-0 transition-all cursor-pointer"
        >
          Open Image Scanner
        </button>
      </div>
    </div>
  );
}

function InfoCard({ icon: Icon, accent, title, description }) {
  return (
    <div className="bg-white border border-[#EEE8F2] rounded-3xl p-6 shadow-xs hover:shadow-md transition-shadow">
      <div className={`w-12 h-12 rounded-2xl ${accent} flex items-center justify-center mb-4`}>
        <Icon className="w-6 h-6" />
      </div>
      <h2 className="font-display text-[21px] font-bold text-[#28202E] mb-2">{title}</h2>
      <p className="text-base text-[#766D7D] leading-relaxed">{description}</p>
    </div>
  );
}
