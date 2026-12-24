import { Router } from 'express';
import { logger } from '../lib/logger';
import { auth } from '../middleware/auth';
import { isReportReason } from '../services/reviewRules';
import { reportReview } from '../services/reviewModeration';
import { isReviewTarget } from '../services/reviewTables';

const router = Router();

// POST /api/reviews/:type/:id/report — type is boutique or dress
router.post('/:type/:id/report', auth, async (req, res) => {
  const { type, id } = req.params as { type: string; id: string };
  const { reason } = (req.body ?? {}) as { reason?: unknown };

  if (!isReviewTarget(type)) {
    res.status(404).json({ data: null, error: 'Review not found' });
    return;
  }
  if (!isReportReason(reason)) {
    res.status(400).json({ data: null, error: 'reason must be offensive, spam, false or other' });
    return;
  }

  const { outcome, error } = await reportReview(type, id, req.user!.id, reason);
  if (error) {
    logger.error('POST /reviews/:type/:id/report failed', error);
    res.status(500).json({ data: null, error: error.message });
    return;
  }
  if (outcome === 'not_found') {
    res.status(404).json({ data: null, error: 'Review not found' });
    return;
  }
  if (outcome === 'own_review') {
    res.status(400).json({ data: null, error: 'You cannot report your own review' });
    return;
  }

  logger.info(`Review reported: ${type} ${id} (${reason})`);
  res.status(201).json({ data: { id }, error: null });
});

export default router;
