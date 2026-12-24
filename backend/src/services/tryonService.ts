import { HarmBlockThreshold, HarmCategory, type Part } from '@google/genai';
import { ai, aiImage } from '../lib/googleAI';
import { logger } from '../lib/logger';
import { VTO_MODEL, engineFor, imageSizeFor } from './tryonModels';
import { buildTryOnPrompt } from './tryonPrompt';
import type { ImageOutput, TryOnInput } from '../types/tryon';

// Portrait output so the whole gown fits; wedding dresses look wrong in square crops.
export const ASPECT_RATIO = process.env.BRIDEE_TRYON_ASPECT_RATIO ?? '3:4';
// Max extra views of the same dress to send alongside the main photo.
export const MAX_DRESS_IMAGES = 3;

export interface TryOnOptions {
  // An id from tryonModels.ts. The original model ignores aspectRatio and prompt.
  model: string;
  // Only the admin try-on lab sets these two
  aspectRatio?: string;
  prompt?: string;
}

interface ServiceResult<T> {
  data: T | null;
  error: string | null;
}

async function runGemini(input: TryOnInput, options: TryOnOptions): Promise<ServiceResult<ImageOutput>> {
  const { model } = options;
  const dressImages = input.dressImages.slice(0, MAX_DRESS_IMAGES);
  const prompt = options.prompt ?? buildTryOnPrompt(input.dress, dressImages.length);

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
      imageConfig: { aspectRatio: options.aspectRatio ?? ASPECT_RATIO, imageSize: imageSizeFor(model) },
      safetySettings: [
        { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
        { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
        { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
        { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE },
      ],
    },
  });

  const candidate = response.candidates?.[0];
  // Some models also return draft images as "thoughts"; the result is the first part that isn't one
  const imagePart = candidate?.content?.parts?.find((p) => !p.thought && p.inlineData?.data);
  const data = imagePart?.inlineData?.data;

  if (!data) {
    const reason = candidate?.finishReason ?? response.promptFeedback?.blockReason ?? 'unknown';
    return { data: null, error: `${model} returned no image (reason: ${reason})` };
  }

  return { data: { base64: data, mimeType: imagePart?.inlineData?.mimeType ?? 'image/png' }, error: null };
}

async function runVto(input: TryOnInput): Promise<ServiceResult<ImageOutput>> {
  logger.info(`Calling ${VTO_MODEL}...`);
  const mainDress = input.dressImages[0];
  if (!mainDress) {
    return { data: null, error: 'No dress image supplied' };
  }

  const response = await ai.models.recontextImage({
    model: VTO_MODEL,
    source: {
      personImage: { imageBytes: input.person.base64 },
      productImages: [{ productImage: { imageBytes: mainDress.base64 } }],
    },
    config: { outputMimeType: 'image/jpeg', numberOfImages: 1 },
  });

  const data = response.generatedImages?.[0]?.image?.imageBytes;
  if (!data) {
    return { data: null, error: `${VTO_MODEL} returned no image` };
  }
  return { data: { base64: data, mimeType: 'image/jpeg' }, error: null };
}

export async function processTryOn(input: TryOnInput, options: TryOnOptions): Promise<ServiceResult<ImageOutput>> {
  try {
    return engineFor(options.model) === 'vto' ? await runVto(input) : await runGemini(input, options);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error(`Try-on model "${options.model}" failed`, err);
    return { data: null, error: message };
  }
}
