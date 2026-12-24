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
  hidden_at: string | null;
};

export type ReviewView = {
  id: string;
  // The writer's profile name, or null when she has none
  author_name: string | null;
  rating: number;
  review_text: string | null;
  created_at: string;
  updated_at: string;
  is_mine: boolean;
  // Only ever true on the viewer's own review
  is_hidden: boolean;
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

export const REPORT_REASONS = ['offensive', 'spam', 'false', 'other'] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];

export function isReportReason(value: unknown): value is ReportReason {
  return REPORT_REASONS.includes(value as ReportReason);
}

function isMine(row: ReviewRow, viewerId: string | undefined): boolean {
  return viewerId !== undefined && row.user_id === viewerId;
}

// Hidden reviews are shown to nobody but their writer, who sees that hers is hidden
export function visibleTo(rows: ReviewRow[], viewerId: string | undefined, reportedIds: Set<string>): ReviewRow[] {
  return rows.filter((row) => isMine(row, viewerId) || (row.hidden_at === null && !reportedIds.has(row.id)));
}

// Reviewer ids are account ids, so nobody gets them; a member only learns which review is her own
export function toReviewView(row: ReviewRow, viewerId: string | undefined, names: Map<string, string>): ReviewView {
  return {
    id: row.id,
    author_name: names.get(row.user_id) ?? null,
    rating: row.rating,
    review_text: row.body,
    created_at: row.created_at,
    updated_at: row.updated_at,
    is_mine: isMine(row, viewerId),
    is_hidden: row.hidden_at !== null,
  };
}
