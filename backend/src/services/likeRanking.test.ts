import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inRankOrder, isLikePeriod, periodStart, rankLikes } from './likeRanking';

const like = (boutique_dress_id: string, day: number) => ({
  boutique_dress_id,
  created_at: `2026-12-${String(day).padStart(2, '0')}T00:00:00+00:00`,
});

test('most liked first, ties broken by the latest like', () => {
  const ranked = rankLikes([like('a', 1), like('b', 2), like('c', 9), like('b', 3), like('d', 5)]);
  assert.deepEqual(ranked, [
    { boutique_dress_id: 'b', likes: 2 },
    { boutique_dress_id: 'c', likes: 1 },
    { boutique_dress_id: 'd', likes: 1 },
    { boutique_dress_id: 'a', likes: 1 },
  ]);
});

test('rows are put in ranking order and hidden dresses drop out', () => {
  const ranked = rankLikes([like('a', 1), like('b', 2), like('b', 3), like('gone', 4)]);
  const ordered = inRankOrder(ranked, [{ id: 'a' }, { id: 'b' }]);
  assert.deepEqual(ordered.map(({ row, likes }) => [row.id, likes]), [['b', 2], ['a', 1]]);
});

test('week and month look back 7 and 30 days', () => {
  const now = new Date('2026-12-24T12:00:00Z');
  assert.equal(periodStart('week', now), '2026-12-17T12:00:00.000Z');
  assert.equal(periodStart('month', now), '2026-11-24T12:00:00.000Z');
  assert.equal(periodStart('all', now), null);
  assert.equal(isLikePeriod('year'), false);
});
