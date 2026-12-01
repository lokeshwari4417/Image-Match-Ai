import JSZip from 'jszip';

export function downloadSingleImage(imageItem) {
  if (!imageItem?.file) return;
  const url = URL.createObjectURL(imageItem.file);
  const a = document.createElement('a');
  a.href = url;
  a.download = imageItem.name || 'image';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadImagesAsZip(imageItems, zipName = 'ImageMatch-AI-Group.zip') {
  const validItems = (imageItems || []).filter((item) => item?.file);
  if (validItems.length === 0) {
    throw new Error('No downloadable image files available.');
  }

  const zip = new JSZip();
  const usedNames = new Map();

  for (const item of validItems) {
    let filename = item.name || 'image';
    if (usedNames.has(filename)) {
      const count = usedNames.get(filename) + 1;
      usedNames.set(filename, count);
      const dotIdx = filename.lastIndexOf('.');
      filename =
        dotIdx > 0
          ? `${filename.slice(0, dotIdx)}_${count}${filename.slice(dotIdx)}`
          : `${filename}_${count}`;
    } else {
      usedNames.set(filename, 1);
    }
    zip.file(filename, item.file);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = zipName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
