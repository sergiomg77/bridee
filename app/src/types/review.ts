export type ReviewTargetType = 'boutique' | 'dress';

// GET/POST /api/boutiques/:id/reviews and /api/dresses/:boutiqueDressId/reviews
export interface Review {
  id: string;
  rating: number;
  review_text: string | null;
  created_at: string;
  updated_at: string;
  is_mine: boolean;
}
