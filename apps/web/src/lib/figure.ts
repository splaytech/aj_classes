// Prepares a question figure in the browser before upload: checks the file, shrinks it and
// re-encodes it. Re-encoding drops everything except the pixels, including location data from phone
// cameras. The picture keeps its own type where it can, so line art in a PNG stays sharp.

import { MOCK_FIGURE, MOCK_FIGURE_LIMITS } from '@/constants';

/** An error message for a file that can't be used, or '' when it's fine to try. */
export function checkFigureFile(file: { type: string; size: number }): string {
  if (!(MOCK_FIGURE_LIMITS.acceptedTypes as readonly string[]).includes(file.type)) {
    return MOCK_FIGURE.wrongType;
  }
  if (file.size > MOCK_FIGURE_LIMITS.maxInputBytes) return MOCK_FIGURE.tooLarge;
  return '';
}

/** The size to draw at: the long edge capped, never enlarged. */
export function fitWithin(width: number, height: number, maxSide: number) {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** The picture ready to upload, or null if it can't be read or can't be made small enough. */
export async function prepareFigure(file: File): Promise<Blob | null> {
  let image: ImageBitmap;
  try {
    image = await createImageBitmap(file);
  } catch {
    return null;
  }

  const size = fitWithin(image.width, image.height, MOCK_FIGURE_LIMITS.maxDimension);
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext('2d');
  if (context) {
    // A transparent background would hide black lines in dark mode and turn black in a JPEG.
    context.fillStyle = 'white';
    context.fillRect(0, 0, size.width, size.height);
    context.drawImage(image, 0, 0, size.width, size.height);
  }
  image.close();

  for (const type of [file.type, MOCK_FIGURE_LIMITS.fallbackType]) {
    const blob = await canvasToBlob(canvas, type);
    // Some browsers can't write WebP and quietly hand back another type.
    if (blob?.type === type && blob.size <= MOCK_FIGURE_LIMITS.maxStoredBytes) return blob;
  }
  return null;
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, MOCK_FIGURE_LIMITS.outputQuality));
}
