import { test } from 'node:test';
import assert from 'node:assert/strict';
import { REVIEW_MAX_LENGTH, parseReviewInput, toReviewView } from './reviewRules';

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

test('reviewer ids are never returned, only whether the review is the viewer\'s own', () => {
  const row = { id: 'r1', user_id: 'u1', rating: 5, body: 'lovely', created_at: 'a', updated_at: 'b' };
  assert.equal('user_id' in toReviewView(row, 'u1'), false);
  assert.equal(toReviewView(row, 'u1').is_mine, true);
  assert.equal(toReviewView(row, 'u2').is_mine, false);
  assert.equal(toReviewView(row, undefined).is_mine, false);
  assert.equal(toReviewView(row, 'u1').review_text, 'lovely');
});
