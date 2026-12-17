import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildLikeProfile, rankCandidates, scoreDress, DnaAnswers, RankableCandidate } from './dnaRanking';

const EMPTY_LIKES = buildLikeProfile([]);

const dna = (overrides: Partial<DnaAnswers> = {}): DnaAnswers => ({
  energy_anchor: null,
  construction_priority: null,
  budget_range: null,
  silhouette: [],
  detail_draw: [],
  inspiration_source: [],
  non_negotiables: [],
  soul_weight: null,
  ...overrides,
});

const candidate = (id: string, dress: RankableCandidate['dresses'], extra: Partial<RankableCandidate> = {}): RankableCandidate & { id: string } => ({
  id,
  created_at: '2026-12-01T00:00:00Z',
  price_currency: 'VND',
  dresses: dress,
  ...extra,
});

test('silhouette answer puts matching dresses first', () => {
  const ranked = rankCandidates(
    [candidate('sheath', { silhouette: 'Sheath' }), candidate('ballgown', { silhouette: 'Ball Gown' })],
    dna({ silhouette: ['Ball Gown'] }),
    EMPTY_LIKES,
  );
  assert.deepEqual(ranked.map((c) => c.id), ['ballgown', 'sheath']);
});

test('matching is case-insensitive', () => {
  const score = scoreDress(candidate('x', { silhouette: 'tea-LENGTH' }), dna({ silhouette: ['Tea-Length'] }), EMPTY_LIKES);
  assert.ok(score > 0);
});

test('energy, details and non-negotiables add up', () => {
  const d = dna({ energy_anchor: 'Ethereal & Dreamy', detail_draw: ['Lace & Embroidery'], non_negotiables: ['Pockets'] });
  const full = scoreDress(candidate('a', { style_tags: ['Ethereal'], fabric: ['Lace'], details: ['Pockets'] }), d, EMPTY_LIKES);
  const partial = scoreDress(candidate('b', { style_tags: ['Ethereal'] }), d, EMPTY_LIKES);
  assert.ok(full > partial && partial > 0);
});

test('budget: in range scores above far over budget', () => {
  const d = dna({ budget_range: '10–20 million VND' });
  const fits = scoreDress(candidate('a', {}, { price_sale: 15_000_000 }), d, EMPTY_LIKES);
  const over = scoreDress(candidate('b', {}, { price_sale: 80_000_000 }), d, EMPTY_LIKES);
  const rentFits = scoreDress(candidate('c', {}, { price_sale: 80_000_000, price_rental: 5_000_000 }), d, EMPTY_LIKES);
  assert.ok(fits > 0 && over < 0 && rentFits > 0);
});

test('budget ignored for non-VND prices', () => {
  const d = dna({ budget_range: 'Under 10 million VND' });
  assert.equal(scoreDress(candidate('a', {}, { price_sale: 2000, price_currency: 'USD' }), d, EMPTY_LIKES), 0);
});

test('liked dresses pull similar ones up without a quiz', () => {
  const likes = buildLikeProfile([
    { silhouette: 'Mermaid', fabric: ['Satin'] },
    { silhouette: 'Mermaid', fabric: ['Lace'] },
  ]);
  const ranked = rankCandidates(
    [candidate('aline', { silhouette: 'A-Line' }), candidate('mermaid', { silhouette: 'Mermaid' })],
    null,
    likes,
  );
  assert.equal(ranked[0].id, 'mermaid');
});

test('no DNA and no likes keeps newest first', () => {
  const ranked = rankCandidates(
    [
      candidate('old', {}, { created_at: '2026-01-01T00:00:00Z' }),
      candidate('new', {}, { created_at: '2026-12-01T00:00:00Z' }),
    ],
    null,
    EMPTY_LIKES,
  );
  assert.deepEqual(ranked.map((c) => c.id), ['new', 'old']);
});

test('unknown answers and missing dress data score zero', () => {
  assert.equal(scoreDress(candidate('a', null), dna({ silhouette: ['Ball Gown'] }), EMPTY_LIKES), 0);
  assert.equal(scoreDress(candidate('b', { silhouette: 'Ball Gown' }), dna({ silhouette: ['Nonexistent'] }), EMPTY_LIKES), 0);
});
