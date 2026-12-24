export type DbError = { code?: string; message: string };

// Each kind of review has its own table, keyed by what it is about, and its own column in review_reports
export const REVIEW_TABLES = {
  boutique: { table: 'boutique_reviews', targetColumn: 'boutique_id', reportColumn: 'boutique_review_id' },
  dress: { table: 'dress_reviews', targetColumn: 'boutique_dress_id', reportColumn: 'dress_review_id' },
} as const;

export type ReviewTarget = keyof typeof REVIEW_TABLES;

export function isReviewTarget(value: unknown): value is ReviewTarget {
  return value === 'boutique' || value === 'dress';
}
