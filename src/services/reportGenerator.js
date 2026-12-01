import { jsPDF } from 'jspdf';
import { formatBytes, formatDate, formatDuration } from '../utils/formatters.js';

/**
 * Sanitizes text for jsPDF's standard WinAnsi Helvetica font so special Unicode
 * filenames (emojis, non-Latin scripts) never corrupt PDF layout.
 */
function safePdfText(value = '') {
  return String(value).replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
}

/**
 * Generates and downloads a clean, multi-page PDF analysis report using jsPDF.
 *
 * @param {object} scanResult
 */
export function generatePDFReport(scanResult) {
  if (!scanResult?.summary) {
    throw new Error('No scan results available to export.');
  }

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  let y = 0;

  const ensureSpace = (neededHeight) => {
    if (y + neededHeight > pageHeight - 18) {
      doc.addPage();
      y = 18;
    }
  };

  // Header Banner (Deep Plum #472B52)
  doc.setFillColor(71, 43, 82);
  doc.rect(0, 0, pageWidth, 34, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('ImageMatch AI', margin, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(240, 233, 255);
  doc.text('Intelligent Duplicate & Similar Image Detection Report', margin, 22);
  doc.text(`Generated: ${safePdfText(formatDate(scanResult.scannedAt))}`, margin, 28);

  y = 44;

  // Executive Summary
  doc.setTextColor(40, 32, 46);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('Executive Summary', margin, y);
  y += 6;

  const { summary } = scanResult;
  const stats = [
    ['Total Images Analyzed', String(summary.totalImages)],
    ['Exact Duplicates', `${summary.exactDuplicateCount} (${summary.exactGroupCount} groups)`],
    ['Visually Similar Pairs', `${summary.similarPairCount} (${summary.similarGroupCount} groups)`],
    ['Unique Images', String(summary.uniqueCount)],
    ['Total Storage Analyzed', formatBytes(summary.totalSizeBytes)],
    ['Reclaimable Duplicate Space', formatBytes(summary.reclaimableBytes)],
    ['Similarity Threshold', `${scanResult.thresholdUsed || 80}%`],
    ['Scan Duration', formatDuration(scanResult.durationMs || 0)],
  ];

  const colW = contentWidth / 2 - 2;
  doc.setFontSize(9.5);
  for (let i = 0; i < stats.length; i += 2) {
    ensureSpace(14);
    const rowY = y;
    for (let col = 0; col < 2; col++) {
      const item = stats[i + col];
      if (!item) continue;
      const x = margin + col * (colW + 4);
      doc.setFillColor(250, 248, 252);
      doc.setDrawColor(238, 232, 242);
      doc.roundedRect(x, rowY, colW, 11, 2, 2, 'FD');

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(118, 109, 125);
      doc.text(item[0], x + 3, rowY + 4.5);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(40, 32, 46);
      doc.text(safePdfText(item[1]), x + 3, rowY + 9);
    }
    y += 13;
  }

  y += 4;

  // Exact Duplicate Groups
  ensureSpace(16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(40, 32, 46);
  doc.text(`Exact Duplicate Groups (${(scanResult.exactGroups || []).length})`, margin, y);
  y += 6;

  if (!scanResult.exactGroups || scanResult.exactGroups.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(118, 109, 125);
    doc.text('No exact byte-identical duplicate images were detected.', margin, y);
    y += 8;
  } else {
    for (const group of scanResult.exactGroups) {
      ensureSpace(18);
      doc.setFillColor(255, 232, 240);
      doc.setDrawColor(255, 204, 217);
      doc.roundedRect(margin, y, contentWidth, 8, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(185, 46, 58);
      doc.text(
        `Exact Group #${group.groupNumber} - ${group.images.length} files (100% SHA-256 Match)`,
        margin + 3,
        y + 5.3
      );
      y += 10;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(118, 109, 125);
      doc.text(`SHA-256: ${String(group.sha256 || '').slice(0, 32)}...`, margin + 2, y);
      y += 4.5;

      doc.setTextColor(40, 32, 46);
      for (const img of group.images) {
        const line = `- ${safePdfText(img.name)} (${img.width}x${img.height}, ${formatBytes(img.size)}, ${img.format})`;
        const wrapped = doc.splitTextToSize(line, contentWidth - 4);
        ensureSpace(wrapped.length * 4.2 + 2);
        doc.text(wrapped, margin + 2, y);
        y += wrapped.length * 4.2 + 1;
      }
      y += 3;
    }
  }

  y += 4;

  // Visually Similar Groups
  ensureSpace(16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(40, 32, 46);
  doc.text(`Visually Similar Groups (${(scanResult.similarGroups || []).length})`, margin, y);
  y += 6;

  if (!scanResult.similarGroups || scanResult.similarGroups.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(118, 109, 125);
    doc.text('No visually similar image groups exceeded the configured similarity threshold.', margin, y);
    y += 8;
  } else {
    for (const group of scanResult.similarGroups) {
      ensureSpace(16);
      doc.setFillColor(240, 233, 255);
      doc.setDrawColor(223, 209, 255);
      doc.roundedRect(margin, y, contentWidth, 8, 1.5, 1.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(71, 43, 82);
      doc.text(
        `Similar Group #${group.groupNumber} - ${group.images.length} files (Avg Visual Similarity: ${group.avgSimilarity}%)`,
        margin + 3,
        y + 5.3
      );
      y += 10;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(40, 32, 46);
      for (const img of group.images) {
        const line = `- ${safePdfText(img.name)} (${img.width}x${img.height}, ${formatBytes(img.size)}, ${img.format}) - Best Match: ${img.bestSimilarity}%`;
        const wrapped = doc.splitTextToSize(line, contentWidth - 4);
        ensureSpace(wrapped.length * 4.2 + 2);
        doc.text(wrapped, margin + 2, y);
        y += wrapped.length * 4.2 + 1;
      }
      y += 3;
    }
  }

  // Technical & Privacy Note
  ensureSpace(22);
  y += 4;
  doc.setDrawColor(238, 232, 242);
  doc.line(margin, y, pageWidth - margin, y);
  y += 5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(40, 32, 46);
  doc.text('Technical Methodology & Privacy Statement', margin, y);
  y += 4.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(118, 109, 125);
  const note =
    'Exact duplicates are identified via cryptographic SHA-256 file byte digests. Visual similarity scores represent algorithmic similarity computed from 64-bit Perceptual Hashing (2D-DCT pHash) and Difference Hashing (dHash) Hamming distances, not semantic identity. All image processing was executed locally in your browser; no images were uploaded to external servers.';
  const wrappedNote = doc.splitTextToSize(note, contentWidth);
  doc.text(wrappedNote, margin, y);

  const timestamp = new Date().toISOString().slice(0, 10);
  doc.save(`ImageMatch-AI-Report-${timestamp}.pdf`);
}
