export type ReviewTargetType = 'boutique' | 'dress';

// Matches the reasons the API accepts
export const REPORT_REASONS = ['offensive', 'spam', 'false', 'other'] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];

// GET/POST /api/boutiques/:id/reviews and /api/dresses/:boutiqueDressId/reviews
export interface Review {
  id: string;
  // The writer's profile name, or null when she has none
  author_name: string | null;
  rating: number;
  review_text: string | null;
  created_at: string;
  updated_at: string;
  is_mine: boolean;
  // Hidden by an admin; only the writer still gets it
  is_hidden: boolean;
}
