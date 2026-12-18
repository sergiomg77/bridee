const supabaseUrl = process.env.EXPO_PUBLIC_BRIDEE_SUPABASE_URL ?? '';

/**
 * Display sizes for public storage images. Originals are phone-camera JPEGs
 * (often 5–9 MB), so screens ask Supabase Storage image transformations for a
 * resized copy instead of downloading the original.
 * - thumb: logos, avatars, small pickers (~100pt)
 * - card:  grid and carousel cards (~160–200pt wide)
 * - large: full-width photos (swipe card, detail carousel, hero)
 * - zoom:  full-screen pinch/zoom viewer
 */
export type ImageSize = 'thumb' | 'card' | 'large' | 'zoom' | 'original';

const SIZE_PARAMS: Record<Exclude<ImageSize, 'original'>, { width: number; quality: number }> = {
  thumb: { width: 240, quality: 70 },
  card: { width: 600, quality: 70 },
  large: { width: 1080, quality: 75 },
  zoom: { width: 1600, quality: 80 },
};

export function getStorageUrl(bucket: string, path: string, size: ImageSize = 'original'): string {
  if (size === 'original') {
    return `${supabaseUrl}/storage/v1/object/public/${bucket}/${path}`;
  }
  const { width, quality } = SIZE_PARAMS[size];
  return `${supabaseUrl}/storage/v1/render/image/public/${bucket}/${path}?width=${width}&quality=${quality}`;
}
