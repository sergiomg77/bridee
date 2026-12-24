import { Router } from 'express';
import { logger } from '../lib/logger';
import { adminOnly } from '../middleware/adminOnly';
import { buildTryOnPrompt } from '../services/tryonPrompt';
import { TRYON_MODELS, engineFor, isTryOnModel } from '../services/tryonModels';
import { ASPECT_RATIO, MAX_DRESS_IMAGES, processTryOn } from '../services/tryonService';
import { getLiveModel, setLiveModel } from '../services/tryonSettings';
import type { ImageInput } from '../types/tryon';

// Admin try-on lab: run the production try-on code with a custom prompt / model / aspect ratio
// on uploaded photos, so prompt variants can be tested without a redeploy.
// It also shows and switches the model the app itself uses (PUT /live-model).
// Lab runs store nothing: images come in the request and the result goes back in the response.
// This is the one place the backend calls Google synchronously (admin-only test tool, no queue row).

const router = Router();

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ASPECT_RATIOS = ['1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9'];
const MAX_PROMPT_LENGTH = 20000;

const MODEL_ERROR = `model must be one of ${TRYON_MODELS.map((m) => m.id).join(', ')}`;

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
// The prompt production would build for N dress photos (no catalogue facts), the models on offer and the live one.
// liveError is set when the saved choice couldn't be read, so live is a fallback.
router.get('/defaults', adminOnly, async (req, res) => {
  const dressImages = clampDressCount(req.query.dressImages);
  const { error: liveError, ...live } = await getLiveModel();
  res.json({
    data: {
      prompt: buildTryOnPrompt(null, dressImages),
      live,
      liveError,
      models: TRYON_MODELS.map(({ id, label, note }) => ({ id, label, note, usesPrompt: engineFor(id) === 'gemini' })),
      aspectRatio: ASPECT_RATIO,
      aspectRatios: ASPECT_RATIOS,
      maxDressImages: MAX_DRESS_IMAGES,
    },
    error: null,
  });
});

// PUT /api/admin/tryon-lab/live-model — { model } switches the model every new try-on in the app uses
router.put('/live-model', adminOnly, async (req, res) => {
  const { model } = (req.body ?? {}) as { model?: unknown };
  if (!isTryOnModel(model)) {
    res.status(400).json({ data: null, error: MODEL_ERROR });
    return;
  }

  const { data, error } = await setLiveModel(model, req.user!.id);
  if (error || !data) {
    logger.error('PUT /admin/tryon-lab/live-model failed', error);
    res.status(500).json({ data: null, error: error ?? 'Could not save the live model' });
    return;
  }

  logger.info(`Admin ${req.user!.id} switched the live try-on model to ${model}`);
  res.json({ data, error: null });
});

// POST /api/admin/tryon-lab/run
// Body: { person, dressImages[], model, prompt, aspectRatio } — the original model needs no prompt or aspectRatio
router.post('/run', adminOnly, async (req, res) => {
  const body = req.body as Record<string, unknown>;
  const { person, dressImages, prompt, model, aspectRatio } = body;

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
  if (!isTryOnModel(model)) {
    res.status(400).json({ data: null, error: MODEL_ERROR });
    return;
  }
  const usesPrompt = engineFor(model) === 'gemini';
  if (usesPrompt) {
    if (typeof prompt !== 'string' || prompt.trim().length === 0 || prompt.length > MAX_PROMPT_LENGTH) {
      res.status(400).json({ data: null, error: `prompt is required (max ${MAX_PROMPT_LENGTH} characters)` });
      return;
    }
    if (typeof aspectRatio !== 'string' || !ASPECT_RATIOS.includes(aspectRatio)) {
      res.status(400).json({ data: null, error: `aspectRatio must be one of ${ASPECT_RATIOS.join(', ')}` });
      return;
    }
  }

  const started = Date.now();
  logger.info(
    `Try-on lab run by ${req.user?.id ?? 'unknown'}: model=${model} ` +
      `aspect=${String(aspectRatio)} dressImages=${dressImages.length}`,
  );

  const { data, error } = await processTryOn(
    { person, dressImages, dress: null },
    usesPrompt ? { model, aspectRatio: aspectRatio as string, prompt: prompt as string } : { model },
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
