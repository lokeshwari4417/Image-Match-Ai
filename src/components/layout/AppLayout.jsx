import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Columns2,
  History,
  Info,
  Layers,
  LayoutDashboard,
  Menu,
  Plus,
  ScanSearch,
  Settings,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'scanner', label: 'Image Scanner', icon: ScanSearch },
  { id: 'results', label: 'Analysis Results', icon: Layers },
  { id: 'comparison', label: 'Image Comparison', icon: Columns2 },
  { id: 'history', label: 'Scan History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'about', label: 'About', icon: Info },
];

export function AppLayout({ children }) {
  const { activePage, setActivePage, uploadedImages, scanResult, scanProgress } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavigate = (pageId) => {
    setActivePage(pageId);
    setMobileMenuOpen(false);
  };

  const currentNav = NAV_ITEMS.find((n) => n.id === activePage) || NAV_ITEMS[0];

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#FFFFFF] border-r border-[#EEE8F2]">
      {/* Brand Header */}
      <div className="flex items-center justify-between px-6 h-20 border-b border-[#EEE8F2] shrink-0">
        <button
          type="button"
          onClick={() => handleNavigate('dashboard')}
          className="flex items-center gap-3 text-left cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#8B5CF6] to-[#FF786E] flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <span className="font-display block text-lg font-extrabold tracking-tight text-[#28202E]">
              ImageMatch AI
            </span>
            <span className="block text-xs font-medium text-[#766D7D]">
              Visual Discovery
            </span>
          </div>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-2 rounded-xl text-[#766D7D] hover:bg-[#FAF8FC] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto" aria-label="Main Navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          let badge = null;
          if (item.id === 'scanner' && uploadedImages.length > 0) {
            badge = uploadedImages.length;
          } else if (item.id === 'results' && scanResult?.summary) {
            badge =
              scanResult.summary.exactGroupCount +
              scanResult.summary.similarGroupCount;
          }

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`relative w-full flex items-center justify-between px-4 py-3 rounded-2xl text-[16px] font-semibold transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#472B52]'
                  : 'text-[#766D7D] hover:text-[#28202E] hover:bg-[#FAF8FC]'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="activeSidebarPill"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  className="absolute inset-0 bg-[#F0E9FF] rounded-2xl -z-0"
                />
              )}
              {isActive && (
                <span className="absolute left-1.5 top-2.5 bottom-2.5 w-1 rounded-full bg-gradient-to-b from-[#8B5CF6] to-[#FF786E] z-10" />
              )}

              <span className="relative z-10 flex items-center gap-3.5 pl-1">
                <Icon
                  className={`w-5 h-5 transition-colors ${
                    isActive ? 'text-[#8B5CF6]' : 'text-[#766D7D]'
                  }`}
                />
                {item.label}
              </span>

              {badge !== null && badge > 0 && (
                <span
                  className={`relative z-10 px-2.5 py-0.5 text-xs rounded-full font-bold ${
                    isActive
                      ? 'bg-[#472B52] text-white'
                      : 'bg-[#FAF8FC] border border-[#EEE8F2] text-[#28202E]'
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Local Privacy Guarantee Card */}
      <div className="p-4 border-t border-[#EEE8F2]">
        <div className="rounded-2xl bg-[#FAF8FC] border border-[#EEE8F2] p-4">
          <div className="flex items-center gap-2 text-[#472B52] font-bold text-sm mb-1.5">
            <ShieldCheck className="w-4 h-4 text-[#279B70] shrink-0" />
            <span>100% Local Privacy</span>
          </div>
          <p className="text-[13px] leading-relaxed text-[#766D7D]">
            Your images stay yours. All image comparisons happen locally in your browser.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF8FC] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 sticky top-0 h-screen z-20">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-[#28202E]/40 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative w-80 max-w-[85vw] h-full z-50"
            >
              <SidebarContent />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Right Column: Top Nav + Main Canvas */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 h-20 bg-white/85 backdrop-blur-md border-b border-[#EEE8F2] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2.5 rounded-2xl border border-[#EEE8F2] text-[#28202E] hover:bg-[#FAF8FC] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <span className="font-display text-xl sm:text-2xl font-bold text-[#28202E] truncate block">
                {currentNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {scanProgress.status === 'running' ? (
              <button
                type="button"
                onClick={() => handleNavigate('scanner')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F0E9FF] text-[#472B52] text-sm font-semibold cursor-pointer"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-[#8B5CF6] animate-pulse" />
                Scanning {scanProgress.completed}/{scanProgress.total}
              </button>
            ) : (
              <span className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#FAF8FC] border border-[#EEE8F2] text-sm font-medium text-[#766D7D]">
                <ShieldCheck className="w-4 h-4 text-[#279B70]" />
                Browser-Local Engine
              </span>
            )}

            <button
              type="button"
              onClick={() => handleNavigate('scanner')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#FF786E] hover:bg-[#f2645a] text-white text-[15px] font-semibold shadow-sm hover:shadow-md active:scale-97 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Scan</span>
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
