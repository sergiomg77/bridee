// The AI models an admin can test in the try-on lab and switch the app to.
// To offer another one, add it here: the lab and the live switch both read this list.

export type TryOnEngine = 'gemini' | 'vto';

export interface TryOnModel {
  id: string;
  label: string;
  note: string;
  // Sent only where set; the others use Google's default, 1K
  imageSize?: '2K';
}

export const VTO_MODEL = 'virtual-try-on-001';
const FALLBACK_MODEL = 'gemini-2.5-flash-image';

// Prices are Google's list price per output image, and dates its published shutdown dates (December 2026).
export const TRYON_MODELS: readonly TryOnModel[] = [
  {
    id: VTO_MODEL,
    label: 'Virtual Try-On (the original)',
    note: 'Made for changing clothes. Uses one dress photo and no prompt. About $0.06 per photo. Google shuts it down on 15 March 2027.',
  },
  {
    id: 'gemini-nano-banana-3',
    label: 'Nano Banana 3',
    note: 'Newest. Redraws the whole photo from the prompt. About $0.05 per photo.',
    imageSize: '2K',
  },
  {
    id: 'gemini-3-pro-image',
    label: 'Nano Banana Pro',
    note: 'Redraws the whole photo from the prompt. About $0.13 per photo.',
    imageSize: '2K',
  },
  {
    id: FALLBACK_MODEL,
    label: 'Nano Banana (first version)',
    note: 'Redraws the whole photo from the prompt. About $0.04 per photo. Google shuts it down on 15 March 2027.',
  },
];

export function isTryOnModel(value: unknown): value is string {
  return TRYON_MODELS.some((m) => m.id === value);
}

export function engineFor(model: string): TryOnEngine {
  return model === VTO_MODEL ? 'vto' : 'gemini';
}

export function imageSizeFor(model: string): '2K' | undefined {
  return TRYON_MODELS.find((m) => m.id === model)?.imageSize;
}

// The model used when no admin has picked one: the Railway variables, or the built-in fallback.
export function defaultModel(env: Record<string, string | undefined>): string {
  if (env.BRIDEE_TRYON_ENGINE === 'vto') return VTO_MODEL;
  return env.BRIDEE_TRYON_MODEL || FALLBACK_MODEL;
}
