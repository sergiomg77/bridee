import { supabase } from '../lib/supabase';
import { ReviewInput, ReviewRow, ReviewView, toReviewView } from './reviewRules';

type DbError = { code?: string; message: string };

// Each kind of review has its own table, keyed by what it is about
const REVIEW_TABLES = {
  boutique: { table: 'boutique_reviews', targetColumn: 'boutique_id' },
  dress: { table: 'dress_reviews', targetColumn: 'boutique_dress_id' },
} as const;

export type ReviewTarget = keyof typeof REVIEW_TABLES;

const REVIEW_COLUMNS = 'id, user_id, rating, body, created_at, updated_at';

export async function listReviews(
  target: ReviewTarget,
  targetId: string,
  viewerId: string | undefined
): Promise<{ data: ReviewView[] | null; error: DbError | null }> {
  const { table, targetColumn } = REVIEW_TABLES[target];
  const { data, error } = await supabase
    .from(table)
    .select(REVIEW_COLUMNS)
    .eq(targetColumn, targetId)
    .order('created_at', { ascending: false });

  if (error) return { data: null, error };
  return { data: (data as unknown as ReviewRow[]).map((row) => toReviewView(row, viewerId)), error: null };
}

// One review per person: writing again replaces the earlier one
export async function saveReview(
  target: ReviewTarget,
  targetId: string,
  userId: string,
  input: ReviewInput
): Promise<{ data: ReviewView | null; error: DbError | null }> {
  const { table, targetColumn } = REVIEW_TABLES[target];

  const { data: existing, error: findError } = await supabase
    .from(table)
    .select('id')
    .eq(targetColumn, targetId)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (findError) return { data: null, error: findError };

  const write = existing
    ? supabase
        .from(table)
        .update({ ...input, updated_at: new Date().toISOString() })
        .eq('id', (existing as { id: string }).id)
    : supabase.from(table).insert({ ...input, user_id: userId, [targetColumn]: targetId });

  const { data, error } = await write.select(REVIEW_COLUMNS).single();
  if (error) return { data: null, error };
  return { data: toReviewView(data as unknown as ReviewRow, userId), error: null };
}
