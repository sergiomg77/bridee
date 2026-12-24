import { apiFetch } from '../api';
import { API } from '../../constants/api';
import type { ReportReason, Review, ReviewTargetType } from '../../types/review';

export const REVIEW_MAX_LENGTH = 1000;

// The API's answer when a boutique owner reviews her own boutique or dress
export const OWN_REVIEW_ERROR = 'own_boutique';

function reviewsUrl(type: ReviewTargetType, id: string): string {
  return type === 'boutique' ? API.boutiques.reviews(id) : API.dresses.reviews(id);
}

export async function getReviews(
  type: ReviewTargetType,
  id: string
): Promise<{ data: Review[] | null; error: string | null }> {
  return apiFetch<Review[]>(reviewsUrl(type, id), { method: 'GET' });
}

// Writing again replaces the bride's earlier review
export async function submitReview(
  type: ReviewTargetType,
  id: string,
  rating: number,
  text: string
): Promise<{ data: Review | null; error: string | null }> {
  return apiFetch<Review>(reviewsUrl(type, id), {
    method: 'POST',
    body: JSON.stringify({ rating, body: text }),
  });
}

export async function reportReview(
  type: ReviewTargetType,
  reviewId: string,
  reason: ReportReason
): Promise<{ data: { id: string } | null; error: string | null }> {
  return apiFetch<{ id: string }>(API.reviews.report(type, reviewId), {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}
