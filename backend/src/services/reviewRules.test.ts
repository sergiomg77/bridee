import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REVIEW_MAX_LENGTH, isReportReason, parseReviewInput, toReviewView, visibleTo } from './reviewRules';

test('rating must be a whole number from 1 to 5', () => {
  for (const rating of [0, 6, 4.5, '5', undefined]) {
    assert.notEqual(parseReviewInput({ rating }).error, null);
  }
  assert.deepEqual(parseReviewInput({ rating: 5 }).input, { rating: 5, body: null });
});

test('text is trimmed, optional and limited', () => {
  assert.deepEqual(parseReviewInput({ rating: 4, body: '  lovely  ' }).input, { rating: 4, body: 'lovely' });
  assert.deepEqual(parseReviewInput({ rating: 4, body: '   ' }).input, { rating: 4, body: null });
  assert.notEqual(parseReviewInput({ rating: 4, body: 'x'.repeat(REVIEW_MAX_LENGTH + 1) }).error, null);
  assert.notEqual(parseReviewInput({ rating: 4, body: 7 }).error, null);
});

const names = new Map([['u1', 'Linh']]);

test('a review carries its writer\'s name, or null without one', () => {
  const row = { id: 'r1', user_id: 'u1', rating: 5, body: null, created_at: 'a', updated_at: 'b', hidden_at: null };
  assert.equal(toReviewView(row, undefined, names).author_name, 'Linh');
  assert.equal(toReviewView({ ...row, user_id: 'u2' }, undefined, names).author_name, null);
});

test('reviewer ids are never returned, only whether the review is the viewer\'s own', () => {
  const row = { id: 'r1', user_id: 'u1', rating: 5, body: 'lovely', created_at: 'a', updated_at: 'b', hidden_at: null };
  assert.equal('user_id' in toReviewView(row, 'u1', names), false);
  assert.equal(toReviewView(row, 'u1', names).is_mine, true);
  assert.equal(toReviewView(row, 'u2', names).is_mine, false);
  assert.equal(toReviewView(row, undefined, names).is_mine, false);
  assert.equal(toReviewView(row, 'u1', names).review_text, 'lovely');
});

test('hidden and reported reviews are left out, except the viewer\'s own', () => {
  const row = (id: string, user_id: string, hidden_at: string | null = null) => ({
    id, user_id, rating: 1, body: null, created_at: 'a', updated_at: 'b', hidden_at,
  });
  const rows = [row('ok', 'u1'), row('hidden', 'u2', 'x'), row('reported', 'u3')];
  const ids = (viewer: string | undefined, reported: string[] = []) =>
    visibleTo(rows, viewer, new Set(reported)).map((r) => r.id);

  assert.deepEqual(ids(undefined), ['ok', 'reported']);
  assert.deepEqual(ids('u1', ['reported']), ['ok']);
  assert.deepEqual(ids('u2'), ['ok', 'hidden', 'reported']);
  assert.equal(toReviewView(rows[1], 'u2', names).is_hidden, true);
});

test('only known report reasons are accepted', () => {
  assert.equal(isReportReason('spam'), true);
  assert.equal(isReportReason('boring'), false);
  assert.equal(isReportReason(undefined), false);
});
