// Prepares photos in the browser before upload. Profile photos (R2a design §7.3, review V16,
// V25) are checked, cropped to a centred square, shrunk and re-encoded; photos of homework
// (item 2, ADR-0003) are shrunk to fit and re-encoded as JPEG.
// Re-encoding drops everything except the pixels, including location data from phone cameras.

import { PHOTO_LIMITS, PROFILE_VALIDATION, WORK_FILE_LIMITS } from '@/constants';

/** An error message for a file that can't be used, or '' when it's fine to try. */
export function checkPhotoFile(file: { type: string; size: number }): string {
  if (!(PHOTO_LIMITS.acceptedTypes as readonly string[]).includes(file.type)) {
    return PROFILE_VALIDATION.photoType;
  }
  if (file.size > PHOTO_LIMITS.maxInputBytes) return PROFILE_VALIDATION.photoTooLarge;
  return '';
}

/** The centred square to cut from an image, and the size to draw it at. */
export function squareCrop(width: number, height: number, maxSize: number) {
  const side = Math.min(width, height);
  return {
    sourceX: Math.round((width - side) / 2),
    sourceY: Math.round((height - side) / 2),
    sourceSide: side,
    outputSide: Math.min(side, maxSize),
  };
}

/** The resized photo, ready to upload, or null if the browser couldn't read the image. */
export async function preparePhoto(file: File): Promise<Blob | null> {
  let image: ImageBitmap;
  try {
    image = await createImageBitmap(file);
  } catch {
    return null;
  }

  const crop = squareCrop(image.width, image.height, PHOTO_LIMITS.maxDimension);
  const canvas = document.createElement('canvas');
  canvas.width = crop.outputSide;
  canvas.height = crop.outputSide;
  canvas
    .getContext('2d')
    ?.drawImage(
      image,
      crop.sourceX,
      crop.sourceY,
      crop.sourceSide,
      crop.sourceSide,
      0,
      0,
      crop.outputSide,
      crop.outputSide,
    );
  image.close();

  // Some browsers (older Safari) can't write WebP and quietly hand back PNG; use JPEG then.
  for (const type of PHOTO_LIMITS.outputTypes) {
    const blob = await canvasToBlob(canvas, type, PHOTO_LIMITS.outputQuality);
    if (blob?.type === type) return blob;
  }
  return null;
}

/** The size to draw an image at so its long edge fits, keeping its shape. Never enlarges. */
export function fitWithin(width: number, height: number, maxLongEdge: number) {
  const scale = Math.min(1, maxLongEdge / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/**
 * A photo of homework, shrunk to fit WORK_FILE_LIMITS.maxImageEdge and re-encoded as JPEG, or
 * null if this browser can't read the image (e.g. HEIC outside Safari) or write a JPEG.
 */
export async function prepareWorkPhoto(file: File): Promise<Blob | null> {
  let image: ImageBitmap;
  try {
    image = await createImageBitmap(file); // applies the camera's rotation, like an <img>
  } catch {
    return null;
  }

  const size = fitWithin(image.width, image.height, WORK_FILE_LIMITS.maxImageEdge);
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext('2d');
  if (context) {
    // Before drawing: transparent parts of a PNG or WebP would otherwise come out black.
    context.fillStyle = WORK_FILE_LIMITS.imageBackground;
    context.fillRect(0, 0, size.width, size.height);
    context.drawImage(image, 0, 0, size.width, size.height);
  }
  image.close();

  const blob = await canvasToBlob(
    canvas,
    WORK_FILE_LIMITS.imageOutputType,
    WORK_FILE_LIMITS.imageQuality,
  );
  return blob?.type === WORK_FILE_LIMITS.imageOutputType ? blob : null;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}
