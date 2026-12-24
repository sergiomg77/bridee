// What counts as a valid review, and what the API returns for one. Shared by boutiques and dresses.

export const REVIEW_MAX_LENGTH = 1000;

// The app shows its own message for this one
export const OWN_REVIEW_ERROR = 'own_boutique';

export type ReviewRow = {
  id: string;
  user_id: string;
  rating: number;
  body: string | null;
  created_at: string;
  updated_at: string;
};

export type ReviewView = {
  id: string;
  rating: number;
  review_text: string | null;
  created_at: string;
  updated_at: string;
  is_mine: boolean;
};

export type ReviewInput = { rating: number; body: string | null };

export function parseReviewInput(raw: unknown): { input: ReviewInput; error: null } | { input: null; error: string } {
  const { rating, body } = (raw ?? {}) as { rating?: unknown; body?: unknown };

  if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return { input: null, error: 'rating must be an integer between 1 and 5' };
  }
  if (body !== undefined && body !== null && typeof body !== 'string') {
    return { input: null, error: 'body must be text' };
  }

  const text = (body ?? '').trim();
  if (text.length > REVIEW_MAX_LENGTH) {
    return { input: null, error: `body must be at most ${REVIEW_MAX_LENGTH} characters` };
  }
  return { input: { rating, body: text || null }, error: null };
}

// Reviewer ids are account ids, so nobody gets them; a member only learns which review is her own
export function toReviewView(row: ReviewRow, viewerId: string | undefined): ReviewView {
  return {
    id: row.id,
    rating: row.rating,
    review_text: row.body,
    created_at: row.created_at,
    updated_at: row.updated_at,
    is_mine: viewerId !== undefined && row.user_id === viewerId,
  };
}
