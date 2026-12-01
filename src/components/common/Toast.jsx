import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';

export function Toast() {
  const { toast } = useApp();

  const styles = {
    success: {
      bg: 'bg-white border-[#BCEAD5]',
      iconBg: 'bg-[#E8F8F1] text-[#279B70]',
      icon: <CheckCircle2 className="w-5 h-5 shrink-0" />,
    },
    warning: {
      bg: 'bg-white border-[#F5D6A0]',
      iconBg: 'bg-[#FFF0E8] text-[#E6A23C]',
      icon: <AlertTriangle className="w-5 h-5 shrink-0" />,
    },
    error: {
      bg: 'bg-white border-[#FFCCD9]',
      iconBg: 'bg-[#FFE8F0] text-[#FF786E]',
      icon: <XCircle className="w-5 h-5 shrink-0" />,
    },
    info: {
      bg: 'bg-white border-[#DFD1FF]',
      iconBg: 'bg-[#F0E9FF] text-[#8B5CF6]',
      icon: <Info className="w-5 h-5 shrink-0" />,
    },
  };

  const current = toast ? styles[toast.type] || styles.info : styles.info;

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          transition={{ duration: 0.2 }}
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3.5 rounded-2xl border shadow-xl text-[15px] font-semibold text-[#28202E] max-w-md ${current.bg}`}
        >
          <span className={`w-8 h-8 rounded-xl flex items-center justify-center ${current.iconBg}`}>
            {current.icon}
          </span>
          <span>{toast.message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
