import { supabase } from '../lib/supabase';
import { getAuthorNames } from './reviewAuthors';
import { ReviewInput, ReviewRow, ReviewView, toReviewView, visibleTo } from './reviewRules';
import { DbError, REVIEW_TABLES, ReviewTarget } from './reviewTables';

const REVIEW_COLUMNS = 'id, user_id, rating, body, created_at, updated_at, hidden_at';

export async function listReviews(
  target: ReviewTarget,
  targetId: string,
  viewerId: string | undefined
): Promise<{ data: ReviewView[] | null; error: DbError | null }> {
  const { table, targetColumn, reportColumn } = REVIEW_TABLES[target];
  const { data, error } = await supabase
    .from(table)
    .select(REVIEW_COLUMNS)
    .eq(targetColumn, targetId)
    .order('created_at', { ascending: false });

  if (error) return { data: null, error };

  // A review she reported stays out of her sight, whatever the admin decides
  let reportedIds = new Set<string>();
  if (viewerId) {
    const { data: reports, error: reportsError } = await supabase
      .from('review_reports')
      .select(reportColumn)
      .eq('reporter_id', viewerId)
      .not(reportColumn, 'is', null);
    if (reportsError) return { data: null, error: reportsError };
    reportedIds = new Set((reports as unknown as Array<Record<string, string>>).map((r) => r[reportColumn]));
  }

  const rows = visibleTo(data as unknown as ReviewRow[], viewerId, reportedIds);
  const { data: names, error: namesError } = await getAuthorNames(rows.map((row) => row.user_id));
  if (!names) return { data: null, error: namesError };
  return { data: rows.map((row) => toReviewView(row, viewerId, names)), error: null };
}

// One review per person: writing again replaces the earlier one. A hidden review stays hidden.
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

  const { data: names, error: namesError } = await getAuthorNames([userId]);
  if (!names) return { data: null, error: namesError };
  return { data: toReviewView(data as unknown as ReviewRow, userId, names), error: null };
}
