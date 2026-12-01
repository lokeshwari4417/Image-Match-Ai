import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Columns2,
  Copy,
  FileSearch,
  History,
  Image as ImageIcon,
  Layers,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext.jsx';
import { formatBytes, formatDate, formatDuration } from '../utils/formatters.js';
import { AnimatedCounter } from '../components/common/AnimatedCounter.jsx';

export function Dashboard() {
  const { setActivePage, scanResult, history } = useApp();

  const stats = useMemo(() => {
    if (scanResult?.summary) {
      return {
        source: 'Current Scan',
        totalImages: scanResult.summary.totalImages,
        exactDuplicates: scanResult.summary.exactDuplicateCount,
        similarPairs: scanResult.summary.similarPairCount,
        uniqueImages: scanResult.summary.uniqueCount,
        similarImages: scanResult.summary.similarImageCount,
        totalStorage: scanResult.summary.totalSizeBytes,
        scannedAt: scanResult.scannedAt,
        durationMs: scanResult.durationMs,
      };
    }

    if (history.length > 0) {
      const agg = history.reduce(
        (acc, entry) => {
          const s = entry.summary || {};
          acc.totalImages += s.totalImages || 0;
          acc.exactDuplicates += s.exactDuplicateCount || 0;
          acc.similarPairs += s.similarPairCount || 0;
          acc.uniqueImages += s.uniqueCount || 0;
          acc.similarImages += s.similarImageCount || 0;
          acc.totalStorage += s.totalSizeBytes || 0;
          return acc;
        },
        {
          totalImages: 0,
          exactDuplicates: 0,
          similarPairs: 0,
          uniqueImages: 0,
          similarImages: 0,
          totalStorage: 0,
        }
      );
      return {
        source: `Across ${history.length} Saved Scan${history.length === 1 ? '' : 's'}`,
        ...agg,
        scannedAt: history[0].scannedAt,
        durationMs: history[0].durationMs,
      };
    }

    return null;
  }, [scanResult, history]);

  const chartData = useMemo(() => {
    if (!stats) return [];
    return [
      { name: 'Unique', count: stats.uniqueImages, color: '#279B70' },
      { name: 'Similar', count: stats.similarImages, color: '#8B5CF6' },
      { name: 'Exact Dupes', count: stats.exactDuplicates, color: '#FF786E' },
    ];
  }, [stats]);

  const latestScan = scanResult || history[0] || null;

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-white border border-[#EEE8F2] rounded-3xl p-7 sm:p-10 shadow-sm">
        {/* Decorative floating pastel shapes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-12 w-64 h-64 rounded-full bg-[#F0E9FF]/70 blur-2xl animate-float-slow"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 right-28 w-52 h-52 rounded-full bg-[#FFF0E8]/80 blur-2xl animate-float-slow"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#F0E9FF] text-[#472B52] text-sm font-semibold mb-4">
              <ShieldCheck className="w-4 h-4 text-[#8B5CF6]" />
              Local Browser Analysis • Zero Server Uploads
            </div>
            <h1 className="font-display text-4xl sm:text-[44px] font-extrabold tracking-tight text-[#28202E] leading-[1.15] mb-3">
              Discover. Compare. Organize.
            </h1>
            <p className="text-base sm:text-[18px] text-[#766D7D] leading-relaxed">
              Find duplicate and visually similar images with intelligent image analysis powered by SHA-256, 2D-DCT Perceptual Hashing, and Difference Hashing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3.5 shrink-0">
            <button
              type="button"
              onClick={() => setActivePage('scanner')}
              className="inline-flex items-center gap-2.5 px-7 py-4 rounded-full bg-[#FF786E] hover:bg-[#f2645a] text-white text-[17px] font-semibold shadow-md hover:shadow-lg hover:scale-[1.02] active:scale-98 transition-all cursor-pointer"
            >
              <ScanSearch className="w-5 h-5" />
              Start New Scan
            </button>

            {scanResult && (
              <button
                type="button"
                onClick={() => setActivePage('results')}
                className="inline-flex items-center gap-2 px-6 py-4 rounded-full bg-[#F0E9FF] hover:bg-[#e5d9ff] text-[#472B52] text-[16px] font-semibold transition-all cursor-pointer"
              >
                View Results
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Statistic Cards */}
      <section aria-label="Analysis Statistics">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="font-display text-[26px] font-bold text-[#28202E]">
            Collection Insights
          </h2>
          {stats && (
            <span className="px-3.5 py-1 rounded-full bg-white border border-[#EEE8F2] text-sm font-medium text-[#766D7D]">
              Source: {stats.source}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          <StatCard
            index={0}
            label="Total Images Analyzed"
            value={stats ? stats.totalImages : 0}
            subtext={
              stats
                ? `${formatBytes(stats.totalStorage)} processed locally`
                : 'No scans completed yet'
            }
            icon={ImageIcon}
            cardBg="bg-[#F0E9FF]/55"
            iconBg="bg-white text-[#8B5CF6]"
          />
          <StatCard
            index={1}
            label="Exact Duplicates"
            value={stats ? stats.exactDuplicates : 0}
            subtext={stats ? 'Identical SHA-256 bytes' : 'Byte-level detection ready'}
            icon={Copy}
            cardBg="bg-[#FFE8F0]/65"
            iconBg="bg-white text-[#FF786E]"
          />
          <StatCard
            index={2}
            label="Similar Image Pairs"
            value={stats ? stats.similarPairs : 0}
            subtext={stats ? 'Matched via pHash & dHash' : 'Visual similarity ready'}
            icon={Sparkles}
            cardBg="bg-[#FFF0E8]/75"
            iconBg="bg-white text-[#E6A23C]"
          />
          <StatCard
            index={3}
            label="Unique Images"
            value={stats ? stats.uniqueImages : 0}
            subtext={stats ? 'Distinct visual items' : 'Upload images to classify'}
            icon={CheckCircle2}
            cardBg="bg-[#E8F8F1]/75"
            iconBg="bg-white text-[#279B70]"
          />
        </div>
      </section>

      {/* Main Grid: Image-Analysis Overview Chart + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="lg:col-span-2 bg-white border border-[#EEE8F2] rounded-3xl p-7 shadow-sm flex flex-col"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <div>
              <h2 className="font-display text-[25px] font-bold text-[#28202E]">
                Image Analysis Overview
              </h2>
              <p className="text-[15px] text-[#766D7D]">
                Visual breakdown of unique, similar, and exact duplicate files
              </p>
            </div>
          </div>

          {stats && stats.totalImages > 0 ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 12, right: 18, left: -10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#EEE8F2" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#766D7D', fontSize: 14, fontWeight: 600 }}
                    axisLine={{ stroke: '#EEE8F2' }}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: '#766D7D', fontSize: 13 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#FAF8FC' }}
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#EEE8F2',
                      borderRadius: '16px',
                      fontSize: '14px',
                      color: '#28202E',
                    }}
                  />
                  <Bar dataKey="count" radius={[14, 14, 0, 0]} maxBarSize={76}>
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex-1 min-h-[260px] flex flex-col items-center justify-center text-center bg-[#FAF8FC] border-2 border-dashed border-[#EEE8F2] rounded-3xl p-8">
              <div className="w-14 h-14 rounded-2xl bg-[#F0E9FF] text-[#8B5CF6] flex items-center justify-center mb-4">
                <FileSearch className="w-7 h-7" />
              </div>
              <h3 className="font-display text-xl font-bold text-[#28202E] mb-2">
                Your Visual Canvas Awaits
              </h3>
              <p className="text-base text-[#766D7D] max-w-md mb-6">
                Upload a batch of photos in the Image Scanner to unlock real similarity charts and duplicate groupings.
              </p>
              <button
                type="button"
                onClick={() => setActivePage('scanner')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#8B5CF6] hover:bg-[#7c4aed] text-white text-base font-semibold transition-all shadow-sm cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Open Image Scanner
              </button>
            </div>
          )}
        </motion.section>

        {/* Recent Activity */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.16 }}
          className="bg-white border border-[#EEE8F2] rounded-3xl p-7 shadow-sm flex flex-col justify-between"
        >
          <div>
            <h2 className="font-display text-[25px] font-bold text-[#28202E] mb-1">
              Recent Activity
            </h2>
            <p className="text-[15px] text-[#766D7D] mb-5">
              Latest completed local inspection
            </p>

            {latestScan ? (
              <div className="p-5 rounded-2xl bg-[#FAF8FC] border border-[#EEE8F2] space-y-3.5 text-[15px]">
                <div className="flex justify-between gap-2">
                  <span className="text-[#766D7D]">Scanned</span>
                  <span className="font-semibold text-[#28202E] text-right">
                    {formatDate(latestScan.scannedAt)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#766D7D]">Total Images</span>
                  <span className="font-bold text-[#28202E]">
                    {latestScan.summary?.totalImages ?? 0}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#766D7D]">Exact Groups</span>
                  <span className="font-bold text-[#FF786E]">
                    {latestScan.summary?.exactGroupCount ?? 0}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#766D7D]">Similar Groups</span>
                  <span className="font-bold text-[#8B5CF6]">
                    {latestScan.summary?.similarGroupCount ?? 0}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[#766D7D]">Duration</span>
                  <span className="font-semibold text-[#28202E]">
                    {formatDuration(latestScan.durationMs)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-7 rounded-2xl bg-[#FAF8FC] border border-dashed border-[#EEE8F2] text-center">
                <History className="w-8 h-8 text-[#8B5CF6] mx-auto mb-3" />
                <p className="text-base font-semibold text-[#28202E] mb-1">
                  No scans recorded yet
                </p>
                <p className="text-sm text-[#766D7D]">
                  Your completed scan summaries will appear right here.
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setActivePage(scanResult ? 'results' : 'history')}
            className="mt-6 w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-full border border-[#EEE8F2] bg-[#FAF8FC] hover:bg-[#F0E9FF] text-[15px] font-semibold text-[#472B52] transition-colors cursor-pointer"
          >
            {scanResult ? 'Explore Full Results' : 'View Scan History'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </motion.section>
      </div>

      {/* Quick Navigation Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <QuickNavCard
          title="Image Scanner"
          description="Drag & drop up to 50 images in a masonry upload studio."
          icon={ScanSearch}
          accent="bg-[#F0E9FF] text-[#8B5CF6]"
          onClick={() => setActivePage('scanner')}
        />
        <QuickNavCard
          title="Analysis Results"
          description="Browse masonry match cards, groups, and export PDF reports."
          icon={Layers}
          accent="bg-[#FFF0E8] text-[#FF786E]"
          onClick={() => setActivePage('results')}
        />
        <QuickNavCard
          title="Image Comparison"
          description="Compare two images side-by-side with zoom & Hamming metrics."
          icon={Columns2}
          accent="bg-[#FFE8F0] text-[#472B52]"
          onClick={() => setActivePage('comparison')}
        />
      </section>
    </div>
  );
}

function StatCard({ index, label, value, subtext, icon: Icon, cardBg, iconBg }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: index * 0.06 }}
      whileHover={{ y: -4 }}
      className={`${cardBg} border border-[#EEE8F2] rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow`}
    >
      <div className="flex items-center justify-between mb-4">
        <span className="text-[15px] font-semibold text-[#472B52]">{label}</span>
        <div
          className={`w-11 h-11 rounded-2xl flex items-center justify-center shadow-2xs ${iconBg}`}
        >
          <Icon className="w-5 h-5" />
        </div>
      </div>
      <div className="font-display text-4xl font-extrabold text-[#28202E] tracking-tight mb-1.5">
        <AnimatedCounter value={value} />
      </div>
      <div className="text-sm text-[#766D7D]">{subtext}</div>
    </motion.div>
  );
}

function QuickNavCard({ title, description, icon: Icon, accent, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-left bg-white border border-[#EEE8F2] rounded-3xl p-6 shadow-sm hover:shadow-md hover:border-[#8B5CF6]/50 hover:-translate-y-1 transition-all group cursor-pointer"
    >
      <div
        className={`w-12 h-12 rounded-2xl ${accent} flex items-center justify-center mb-4 group-hover:scale-105 transition-transform`}
      >
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="font-display text-[21px] font-bold text-[#28202E] mb-1.5 flex items-center justify-between">
        {title}
        <ArrowRight className="w-5 h-5 text-[#766D7D] group-hover:text-[#8B5CF6] group-hover:translate-x-1 transition-all" />
      </h3>
      <p className="text-base text-[#766D7D] leading-relaxed">{description}</p>
    </button>
  );
}
