import { Router } from 'express';
import { logger } from '../lib/logger';
import { adminOnly } from '../middleware/adminOnly';
import { buildTryOnPrompt } from '../services/tryonPrompt';
import {
  MAX_DRESS_IMAGES,
  TRYON_DEFAULTS,
  processTryOn,
  type TryOnEngine,
} from '../services/tryonService';
import type { ImageInput } from '../types/tryon';

// Admin try-on lab: run the production try-on code with a custom prompt / model / aspect ratio
// on uploaded photos, so prompt variants can be tested without a redeploy.
// Nothing is stored: images come in the request and the result goes back in the response.
// This is the one place the backend calls Google synchronously (admin-only test tool, no queue row).

const router = Router();

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ASPECT_RATIOS = ['1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9'];
const MODEL_PATTERN = /^[a-z0-9][a-z0-9.\-]{1,80}$/;
const MAX_PROMPT_LENGTH = 20000;

// Model ids offered as suggestions in the lab. Any Vertex Gemini image model id is accepted.
const SUGGESTED_MODELS = ['gemini-3-pro-image', 'gemini-2.5-flash-image'];

function isImage(value: unknown): value is ImageInput {
  if (typeof value !== 'object' || value === null) return false;
  const img = value as Record<string, unknown>;
  return (
    typeof img.base64 === 'string' &&
    img.base64.length > 0 &&
    typeof img.mimeType === 'string' &&
    ALLOWED_MIME.has(img.mimeType)
  );
}

function clampDressCount(raw: unknown): number {
  const n = parseInt(String(raw ?? '1'), 10);
  if (Number.isNaN(n)) return 1;
  return Math.min(Math.max(n, 1), MAX_DRESS_IMAGES);
}

// GET /api/admin/tryon-lab/defaults?dressImages=N
// The prompt production would build for N dress photos (no catalogue facts), plus current settings.
router.get('/defaults', adminOnly, (req, res) => {
  const dressImages = clampDressCount(req.query.dressImages);
  res.json({
    data: {
      prompt: buildTryOnPrompt(null, dressImages),
      engine: TRYON_DEFAULTS.engine,
      model: TRYON_DEFAULTS.model,
      aspectRatio: TRYON_DEFAULTS.aspectRatio,
      suggestedModels: SUGGESTED_MODELS,
      aspectRatios: ASPECT_RATIOS,
      maxDressImages: MAX_DRESS_IMAGES,
    },
    error: null,
  });
});

// POST /api/admin/tryon-lab/run
// Body: { person, dressImages[], prompt, engine, model, aspectRatio }
router.post('/run', adminOnly, async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const { person, dressImages, prompt, engine, model, aspectRatio } = body;

  if (!isImage(person)) {
    res.status(400).json({ data: null, error: 'person must be { base64, mimeType } (jpeg, png or webp)' });
    return;
  }
  if (
    !Array.isArray(dressImages) ||
    dressImages.length === 0 ||
    dressImages.length > MAX_DRESS_IMAGES ||
    !dressImages.every(isImage)
  ) {
    res.status(400).json({ data: null, error: `dressImages must hold 1 to ${MAX_DRESS_IMAGES} images` });
    return;
  }
  if (engine !== 'gemini' && engine !== 'vto') {
    res.status(400).json({ data: null, error: 'engine must be gemini or vto' });
    return;
  }
  if (engine === 'gemini') {
    if (typeof prompt !== 'string' || prompt.trim().length === 0 || prompt.length > MAX_PROMPT_LENGTH) {
      res.status(400).json({ data: null, error: `prompt is required (max ${MAX_PROMPT_LENGTH} characters)` });
      return;
    }
    if (typeof model !== 'string' || !MODEL_PATTERN.test(model)) {
      res.status(400).json({ data: null, error: 'model must be a Vertex model id, e.g. gemini-3-pro-image' });
      return;
    }
    if (typeof aspectRatio !== 'string' || !ASPECT_RATIOS.includes(aspectRatio)) {
      res.status(400).json({ data: null, error: `aspectRatio must be one of ${ASPECT_RATIOS.join(', ')}` });
      return;
    }
  }

  const chosenEngine: TryOnEngine = engine;
  const started = Date.now();
  logger.info(
    `Try-on lab run by ${req.user?.id ?? 'unknown'}: engine=${chosenEngine} model=${String(model)} ` +
      `aspect=${String(aspectRatio)} dressImages=${dressImages.length}`,
  );

  const { data, error } = await processTryOn(
    { person, dressImages, dress: null },
    chosenEngine === 'gemini'
      ? { engine: 'gemini', model: model as string, aspectRatio: aspectRatio as string, prompt: prompt as string }
      : { engine: 'vto' },
  );
  const elapsedMs = Date.now() - started;

  if (error || !data) {
    logger.warn(`Try-on lab run failed after ${elapsedMs}ms: ${error ?? 'no result'}`);
    res.status(502).json({ data: null, error: error ?? 'Try-on returned no result' });
    return;
  }

  logger.info(`Try-on lab run finished in ${elapsedMs}ms`);
  res.json({ data: { ...data, elapsedMs }, error: null });
});

export default router;
