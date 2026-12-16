import { HarmBlockThreshold, HarmCategory, type Part } from '@google/genai';
import { ai, aiImage } from '../lib/googleAI';
import { logger } from '../lib/logger';
import { buildTryOnPrompt } from './tryonPrompt';
import type { ImageOutput, TryOnInput } from '../types/tryon';

// Which engine renders the try-on.
//  - gemini (default): Gemini image model guided by the dress photos AND the catalogue facts,
//    with explicit "do not change the dress" rules. Fixes dresses being shortened or given slits.
//  - vto: legacy virtual-try-on-001 (Google lists it for shutdown on 2027-01-20). Kept as a fallback.
export type TryOnEngine = 'gemini' | 'vto';

const ENGINE: TryOnEngine = process.env.BRIDEE_TRYON_ENGINE === 'vto' ? 'vto' : 'gemini';
// gemini-2.5-flash-image: about $0.04 per try-on vs $0.14 on gemini-3-pro-image (Arturo's choice, 2026-12-16).
const GEMINI_MODEL = process.env.BRIDEE_TRYON_MODEL ?? 'gemini-2.5-flash-image';
// Portrait output so the whole gown fits; wedding dresses look wrong in square crops.
const ASPECT_RATIO = process.env.BRIDEE_TRYON_ASPECT_RATIO ?? '3:4';
// Max extra views of the same dress to send alongside the main photo.
export const MAX_DRESS_IMAGES = 3;

// Settings production uses right now (env vars on Railway). The admin try-on lab shows these.
export const TRYON_DEFAULTS = {
  engine: ENGINE,
  model: GEMINI_MODEL,
  aspectRatio: ASPECT_RATIO,
} as const;

// Overrides for the admin try-on lab. Production calls processTryOn without them.
export interface TryOnOverrides {
  engine?: TryOnEngine;
  model?: string;
  aspectRatio?: string;
  prompt?: string;
}

interface ServiceResult<T> {
  data: T | null;
  error: string | null;
}

async function runGemini(input: TryOnInput, overrides: TryOnOverrides): Promise<ServiceResult<ImageOutput>> {
  const model = overrides.model ?? GEMINI_MODEL;
  const dressImages = input.dressImages.slice(0, MAX_DRESS_IMAGES);
  const prompt = overrides.prompt ?? buildTryOnPrompt(input.dress, dressImages.length);

  const parts: Part[] = [
    { inlineData: { data: input.person.base64, mimeType: input.person.mimeType } },
    ...dressImages.map((img) => ({ inlineData: { data: img.base64, mimeType: img.mimeType } })),
    { text: prompt },
  ];

  logger.info(`Calling ${model} with ${dressImages.length} dress image(s)...`);

  const response = await aiImage.models.generateContent({
    model,
    contents: [{ role: 'user', parts }],
    config: {
      responseModalities: ['IMAGE'],
      imageConfig: { aspectRatio: overrides.aspectRatio ?? ASPECT_RATIO },
      safetySettings: [
        { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
        { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
        { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
        { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
      ],
    },
  });

  const candidate = response.candidates?.[0];
  const imagePart = candidate?.content?.parts?.find((p) => p.inlineData?.data);
  const data = imagePart?.inlineData?.data;

  if (!data) {
    const reason = candidate?.finishReason ?? response.promptFeedback?.blockReason ?? 'unknown';
    return { data: null, error: `${model} returned no image (reason: ${reason})` };
  }

  return { data: { base64: data, mimeType: imagePart?.inlineData?.mimeType ?? 'image/png' }, error: null };
}

async function runVto(input: TryOnInput): Promise<ServiceResult<ImageOutput>> {
  logger.info('Calling virtual-try-on-001...');
  const mainDress = input.dressImages[0];
  if (!mainDress) {
    return { data: null, error: 'No dress image supplied' };
  }

  const response = await ai.models.recontextImage({
    model: 'virtual-try-on-001',
    source: {
      personImage: { imageBytes: input.person.base64 },
      productImages: [{ productImage: { imageBytes: mainDress.base64 } }],
    },
    config: { outputMimeType: 'image/jpeg', numberOfImages: 1 },
  });

  const data = response.generatedImages?.[0]?.image?.imageBytes;
  if (!data) {
    return { data: null, error: 'virtual-try-on-001 returned no image' };
  }
  return { data: { base64: data, mimeType: 'image/jpeg' }, error: null };
}

export async function processTryOn(
  input: TryOnInput,
  overrides: TryOnOverrides = {},
): Promise<ServiceResult<ImageOutput>> {
  const engine = overrides.engine ?? ENGINE;
  try {
    return engine === 'vto' ? await runVto(input) : await runGemini(input, overrides);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error(`Try-on engine "${engine}" failed`, err);
    return { data: null, error: message };
  }
}
