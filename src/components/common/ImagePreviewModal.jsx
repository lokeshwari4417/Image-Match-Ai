import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, X } from 'lucide-react';
import { formatBytes } from '../../utils/formatters.js';
import { downloadSingleImage } from '../../services/downloadService.js';

export function ImagePreviewModal({ image, onClose }) {
  const [fullUrl, setFullUrl] = useState(null);

  useEffect(() => {
    if (!image?.file) {
      setFullUrl(image?.thumbnailUrl || null);
      return undefined;
    }
    const url = URL.createObjectURL(image.file);
    setFullUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [image]);

  useEffect(() => {
    if (!image) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [image, onClose]);

  return (
    <AnimatePresence>
      {image && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#28202E]/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${image.name}`}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.2 }}
            className="bg-white border border-[#EEE8F2] rounded-3xl shadow-2xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#EEE8F2]">
              <div className="min-w-0 pr-4">
                <h3 className="text-lg font-bold text-[#28202E] truncate">
                  {image.name}
                </h3>
                <p className="text-sm text-[#766D7D]">
                  {image.width} × {image.height} px • {formatBytes(image.size)} • {image.format}
                </p>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                {image.file && (
                  <button
                    type="button"
                    onClick={() => downloadSingleImage(image)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#F0E9FF] text-sm font-semibold text-[#472B52] hover:bg-[#e5d8ff] transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Download
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close preview"
                  className="p-2 rounded-2xl text-[#766D7D] hover:text-[#28202E] hover:bg-[#FAF8FC] transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-[#FAF8FC] flex items-center justify-center p-6 overflow-auto min-h-[320px]">
              {fullUrl && (
                <img
                  src={fullUrl}
                  alt={image.name}
                  className="max-w-full max-h-[72vh] object-contain rounded-2xl shadow-md"
                />
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
