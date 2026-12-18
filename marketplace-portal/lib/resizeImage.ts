import logger from '@/lib/logger';

/**
 * Shrinks a photo in the browser before it is uploaded to storage.
 * Boutique photos straight from a phone camera are 5–9 MB; the app and the
 * AI try-on never need more than ~2000px on the long edge.
 *
 * - Long edge capped at MAX_EDGE, re-encoded as JPEG at JPEG_QUALITY.
 * - EXIF orientation is applied, so rotated phone photos stay upright.
 * - Files that are already small, or that the browser can't decode
 *   (e.g. HEIC outside Safari), are returned unchanged.
 */
const MAX_EDGE = 2000;
const JPEG_QUALITY = 0.85;
const SKIP_BELOW_BYTES = 500 * 1024;

export type ResizeOptions = { maxEdge?: number };

export async function resizeImageForUpload(file: File, options: ResizeOptions = {}): Promise<File> {
  const maxEdge = options.maxEdge ?? MAX_EDGE;

  if (!file.type.startsWith('image/') || file.type === 'image/gif' || file.type === 'image/svg+xml') {
    return file;
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch (err) {
    logger.warn('resizeImageForUpload: could not decode image, uploading original', {
      name: file.name,
      type: file.type,
      error: err instanceof Error ? err.message : String(err),
    });
    return file;
  }

  const srcWidth = bitmap.width;
  const srcHeight = bitmap.height;
  const longEdge = Math.max(srcWidth, srcHeight);
  if (longEdge <= maxEdge && file.size <= SKIP_BELOW_BYTES) {
    bitmap.close();
    return file;
  }

  const scale = Math.min(1, maxEdge / longEdge);
  const width = Math.round(srcWidth * scale);
  const height = Math.round(srcHeight * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap.close();
    logger.warn('resizeImageForUpload: no 2d canvas context, uploading original', { name: file.name });
    return file;
  }

  // JPEG has no transparency: paint white first so transparent PNGs don't turn black.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY));
  if (!blob || blob.size >= file.size) {
    return file;
  }

  const baseName = file.name.replace(/\.[^.]+$/, '') || 'photo';
  const resized = new File([blob], `${baseName}.jpg`, { type: 'image/jpeg', lastModified: Date.now() });
  logger.info('resizeImageForUpload: resized', {
    name: file.name,
    from: `${srcWidth}x${srcHeight} ${Math.round(file.size / 1024)} KB`,
    to: `${width}x${height} ${Math.round(resized.size / 1024)} KB`,
  });
  return resized;
}
