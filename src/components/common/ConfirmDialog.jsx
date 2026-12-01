import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, X } from 'lucide-react';

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCancel?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onCancel]);

  const confirmClasses =
    variant === 'danger'
      ? 'bg-[#FF786E] hover:bg-[#f2645a] text-white'
      : 'bg-[#8B5CF6] hover:bg-[#7c4aed] text-white';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#28202E]/40 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.18 }}
            className="bg-white border border-[#EEE8F2] rounded-3xl shadow-2xl max-w-md w-full p-7"
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex items-center gap-3.5">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                    variant === 'danger'
                      ? 'bg-[#FFE8F0] text-[#FF786E]'
                      : 'bg-[#F0E9FF] text-[#8B5CF6]'
                  }`}
                >
                  <AlertCircle className="w-5 h-5" />
                </div>
                <h2
                  id="confirm-dialog-title"
                  className="text-xl font-bold text-[#28202E]"
                >
                  {title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onCancel}
                aria-label="Close dialog"
                className="text-[#766D7D] hover:text-[#28202E] p-1.5 rounded-xl hover:bg-[#FAF8FC] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-base text-[#766D7D] leading-relaxed mb-7">
              {message}
            </p>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onCancel}
                className="px-5 py-2.5 rounded-2xl border border-[#EEE8F2] text-base font-semibold text-[#28202E] hover:bg-[#FAF8FC] transition-colors cursor-pointer"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className={`px-5 py-2.5 rounded-2xl text-base font-semibold transition-all active:scale-98 cursor-pointer shadow-sm ${confirmClasses}`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
