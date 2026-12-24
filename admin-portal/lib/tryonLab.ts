import { apiFetch } from '@/lib/api';
import logger from '@/lib/logger';

export interface TryOnModel {
  id: string;
  label: string;
  note: string;
  usesPrompt: boolean;
}

export interface LiveModel {
  model: string;
  switchedAt: string | null;
}

export interface LabImage {
  base64: string;
  mimeType: string;
}

export interface LabDefaults {
  prompt: string;
  live: LiveModel;
  // Set when the saved choice couldn't be read, so `live` is the server's fallback
  liveError: string | null;
  models: TryOnModel[];
  aspectRatio: string;
  aspectRatios: string[];
  maxDressImages: number;
}

export interface LabRunRequest {
  person: LabImage;
  dressImages: LabImage[];
  prompt: string;
  model: string;
  aspectRatio: string;
}

export interface LabRunResult {
  base64: string;
  mimeType: string;
  elapsedMs: number;
}

interface Envelope<T> {
  data: T | null;
  error: string | null;
}

export async function fetchLabDefaults(
  token: string,
  dressImages: number,
): Promise<{ data: LabDefaults | null; error: string | null }> {
  const { data, error } = await apiFetch<Envelope<LabDefaults>>(
    `/api/admin/tryon-lab/defaults?dressImages=${dressImages}`,
    {},
    token,
  );
  if (error || !data?.data) {
    return { data: null, error: error ?? data?.error ?? 'Could not load the production prompt' };
  }
  return { data: data.data, error: null };
}

export async function switchLiveModel(
  token: string,
  model: string,
): Promise<{ data: LiveModel | null; error: string | null }> {
  const { data, error } = await apiFetch<Envelope<LiveModel>>(
    '/api/admin/tryon-lab/live-model',
    { method: 'PUT', body: JSON.stringify({ model }) },
    token,
  );
  if (error || !data?.data) {
    return { data: null, error: error ?? data?.error ?? 'Could not switch the model' };
  }
  return { data: data.data, error: null };
}

export async function runLabTryOn(
  token: string,
  request: LabRunRequest,
): Promise<{ data: LabRunResult | null; error: string | null }> {
  const { data, error } = await apiFetch<Envelope<LabRunResult>>(
    '/api/admin/tryon-lab/run',
    { method: 'POST', body: JSON.stringify(request) },
    token,
  );
  if (error || !data?.data) {
    return { data: null, error: error ?? data?.error ?? 'Try-on returned no result' };
  }
  return { data: data.data, error: null };
}

// Longest side sent to the AI. Keeps the request small without visibly losing detail.
const MAX_SIDE = 2048;

// Reads a picked file, shrinks it if it is very large, and returns it as base64 JPEG.
export async function fileToLabImage(file: File): Promise<{ data: LabImage | null; error: string | null }> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { data: null, error: 'Your browser could not read this image' };
    }
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    return { data: { base64: dataUrl.split(',')[1] ?? '', mimeType: 'image/jpeg' }, error: null };
  } catch (err) {
    logger.error('fileToLabImage: could not read image', err);
    return { data: null, error: 'Could not read this image. Try a JPEG or PNG.' };
  }
}
