import React from 'react';
import { CLASSIFICATION, CLASSIFICATION_LABELS } from '../../constants/config.js';

export function ClassificationBadge({ classification }) {
  const label = CLASSIFICATION_LABELS[classification] || 'Unique';

  const classes = {
    [CLASSIFICATION.EXACT_DUPLICATE]:
      'bg-[#FFE8F0] text-[#B92E3A] border-[#FFCCD9]',
    [CLASSIFICATION.VERY_SIMILAR]:
      'bg-[#F0E9FF] text-[#472B52] border-[#DFD1FF]',
    [CLASSIFICATION.POTENTIALLY_SIMILAR]:
      'bg-[#FFF0E8] text-[#B35A24] border-[#FFD9C2]',
    [CLASSIFICATION.UNIQUE]:
      'bg-[#E8F8F1] text-[#279B70] border-[#BCEAD5]',
  };

  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold border shadow-2xs ${
        classes[classification] || classes[CLASSIFICATION.UNIQUE]
      }`}
    >
      {label}
    </span>
  );
}
