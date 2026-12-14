import { Router } from 'express';
import { checkDatabase } from '../services/healthService';

const router = Router();

// GET /health — 200 when the API can query Supabase, 503 when it cannot
router.get('/', async (_req, res) => {
  const db = await checkDatabase();
  const timestamp = new Date().toISOString();

  if (!db.ok) {
    res.status(503).json({
      data: { status: 'degraded', timestamp, database: { ok: false, latencyMs: db.latencyMs } },
      error: `database unreachable: ${db.error}`,
    });
    return;
  }

  res.json({
    data: { status: 'ok', timestamp, database: { ok: true, latencyMs: db.latencyMs } },
    error: null,
  });
});

export default router;
