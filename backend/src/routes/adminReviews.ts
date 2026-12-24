import { Router } from 'express';
import { logger } from '../lib/logger';
import { adminOnly } from '../middleware/adminOnly';
import { getAuthorNames } from '../services/reviewAuthors';
import { deleteReview, isModerationFilter, listForModeration, setReviewHidden } from '../services/reviewModeration';
import { isReviewTarget } from '../services/reviewTables';
import { getUserEmailMap } from '../services/userEmails';

const router = Router();

// GET /api/admin/reviews?show=reported|hidden|all
router.get('/', adminOnly, async (req, res) => {
  const show = req.query.show ?? 'all';
  if (!isModerationFilter(show)) {
    res.status(400).json({ data: null, error: 'show must be reported, hidden or all' });
    return;
  }

  const { data, error } = await listForModeration(show);
  if (error || !data) {
    logger.error('GET /admin/reviews failed', error);
    res.status(500).json({ data: null, error: error?.message ?? 'Failed to load reviews' });
    return;
  }

  let emails: Map<string, string>;
  try {
    emails = await getUserEmailMap();
  } catch (err) {
    logger.error('GET /admin/reviews: getUserEmailMap failed', err);
    res.status(500).json({ data: null, error: 'Failed to fetch user emails' });
    return;
  }

  const { data: names, error: namesError } = await getAuthorNames(data.map((review) => review.user_id));
  if (!names) {
    logger.error('GET /admin/reviews: getAuthorNames failed', namesError);
    res.status(500).json({ data: null, error: 'Failed to load writer names' });
    return;
  }

  res.json({
    data: data.map(({ user_id, ...review }) => ({
      ...review,
      writer_name: names.get(user_id) ?? null,
      writer_email: emails.get(user_id) ?? null,
    })),
    error: null,
  });
});

// PATCH /api/admin/reviews/:type/:id — { hidden: true } hides it, { hidden: false } shows or keeps it
router.patch('/:type/:id', adminOnly, async (req, res) => {
  const { type, id } = req.params as { type: string; id: string };
  const { hidden } = (req.body ?? {}) as { hidden?: unknown };

  if (typeof hidden !== 'boolean') {
    res.status(400).json({ data: null, error: 'hidden must be true or false' });
    return;
  }
  if (!isReviewTarget(type)) {
    res.status(404).json({ data: null, error: 'Review not found' });
    return;
  }

  const { found, error } = await setReviewHidden(type, id, hidden);
  if (error) {
    logger.error('PATCH /admin/reviews/:type/:id failed', error);
    res.status(500).json({ data: null, error: error.message });
    return;
  }
  if (!found) {
    res.status(404).json({ data: null, error: 'Review not found' });
    return;
  }

  logger.info(`Admin ${req.user!.id} set ${type} review ${id} hidden=${hidden}`);
  res.json({ data: { id, hidden }, error: null });
});

// DELETE /api/admin/reviews/:type/:id — cannot be undone
router.delete('/:type/:id', adminOnly, async (req, res) => {
  const { type, id } = req.params as { type: string; id: string };

  if (!isReviewTarget(type)) {
    res.status(404).json({ data: null, error: 'Review not found' });
    return;
  }

  const { found, error } = await deleteReview(type, id);
  if (error) {
    logger.error('DELETE /admin/reviews/:type/:id failed', error);
    res.status(500).json({ data: null, error: error.message });
    return;
  }
  if (!found) {
    res.status(404).json({ data: null, error: 'Review not found' });
    return;
  }

  logger.info(`Admin ${req.user!.id} deleted ${type} review ${id}`);
  res.json({ data: { id }, error: null });
});

export default router;
