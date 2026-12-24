import { supabase } from '../lib/supabase';
import { ReportReason } from './reviewRules';
import { DbError, REVIEW_TABLES, ReviewTarget } from './reviewTables';

// Reported: visible reviews with a report nobody has decided on yet
export type ModerationFilter = 'reported' | 'hidden' | 'all';

export function isModerationFilter(value: unknown): value is ModerationFilter {
  return value === 'reported' || value === 'hidden' || value === 'all';
}

export type ModeratedReview = {
  id: string;
  type: ReviewTarget;
  user_id: string;
  rating: number;
  review_text: string | null;
  created_at: string;
  hidden_at: string | null;
  // Dress title, or null for a boutique review
  dress_title: string | null;
  boutique_name: string | null;
  // Reasons of the reports still waiting for a decision
  open_reports: ReportReason[];
};

type ReviewRow = {
  id: string;
  user_id: string;
  rating: number;
  body: string | null;
  created_at: string;
  hidden_at: string | null;
  review_reports: Array<{ reason: ReportReason; resolved_at: string | null }>;
  boutiques?: { name: string } | null;
  boutique_dresses?: { dresses: { title: string } | null; boutiques: { name: string } | null } | null;
};

const LIST_LIMIT = 200;

const TARGET_SELECT: Record<ReviewTarget, string> = {
  boutique: 'boutiques(name)',
  dress: 'boutique_dresses(dresses(title), boutiques(name))',
};

async function listFromTable(
  target: ReviewTarget,
  filter: ModerationFilter
): Promise<{ data: ModeratedReview[] | null; error: DbError | null }> {
  // An inner join keeps only the reviews that have a matching report
  const reports = filter === 'reported' ? 'review_reports!inner' : 'review_reports';
  let query = supabase
    .from(REVIEW_TABLES[target].table)
    .select(
      `id, user_id, rating, body, created_at, hidden_at, ${reports}(reason, resolved_at), ${TARGET_SELECT[target]}`
    )
    .order('created_at', { ascending: false })
    .limit(LIST_LIMIT);
  if (filter === 'reported') query = query.is('hidden_at', null).is('review_reports.resolved_at', null);
  if (filter === 'hidden') query = query.not('hidden_at', 'is', null);

  const { data, error } = await query;
  if (error) return { data: null, error };

  return {
    data: (data as unknown as ReviewRow[]).map((row) => ({
      id: row.id,
      type: target,
      user_id: row.user_id,
      rating: row.rating,
      review_text: row.body,
      created_at: row.created_at,
      hidden_at: row.hidden_at,
      dress_title: row.boutique_dresses?.dresses?.title ?? null,
      boutique_name: (row.boutiques ?? row.boutique_dresses?.boutiques)?.name ?? null,
      open_reports: row.review_reports.filter((r) => r.resolved_at === null).map((r) => r.reason),
    })),
    error: null,
  };
}

// The newest reviews of boutiques and dresses together
export async function listForModeration(
  filter: ModerationFilter
): Promise<{ data: ModeratedReview[] | null; error: DbError | null }> {
  const [boutique, dress] = await Promise.all([listFromTable('boutique', filter), listFromTable('dress', filter)]);
  if (!boutique.data || !dress.data) return { data: null, error: boutique.error ?? dress.error };

  const all = [...boutique.data, ...dress.data];
  all.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  return { data: all, error: null };
}

// Hides or shows a review. Either way an admin has decided, so its open reports are settled.
export async function setReviewHidden(
  target: ReviewTarget,
  reviewId: string,
  hidden: boolean
): Promise<{ found: boolean; error: DbError | null }> {
  const { table, reportColumn } = REVIEW_TABLES[target];
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from(table)
    .update({ hidden_at: hidden ? now : null })
    .eq('id', reviewId)
    .select('id')
    .maybeSingle();
  if (error || !data) return { found: false, error };

  const { error: reportsError } = await supabase
    .from('review_reports')
    .update({ resolved_at: now })
    .eq(reportColumn, reviewId)
    .is('resolved_at', null);
  return { found: true, error: reportsError };
}

// Deletes a review for good, with its reports
export async function deleteReview(
  target: ReviewTarget,
  reviewId: string
): Promise<{ found: boolean; error: DbError | null }> {
  const { data, error } = await supabase
    .from(REVIEW_TABLES[target].table)
    .delete()
    .eq('id', reviewId)
    .select('id')
    .maybeSingle();
  return { found: data !== null, error };
}

export type ReportOutcome = 'reported' | 'not_found' | 'own_review';

const UNIQUE_VIOLATION = '23505';

export async function reportReview(
  target: ReviewTarget,
  reviewId: string,
  reporterId: string,
  reason: ReportReason
): Promise<{ outcome: ReportOutcome | null; error: DbError | null }> {
  const { table, reportColumn } = REVIEW_TABLES[target];

  const { data: review, error: findError } = await supabase
    .from(table)
    .select('user_id')
    .eq('id', reviewId)
    .is('hidden_at', null)
    .maybeSingle();
  if (findError) return { outcome: null, error: findError };
  if (!review) return { outcome: 'not_found', error: null };
  if ((review as { user_id: string }).user_id === reporterId) return { outcome: 'own_review', error: null };

  const { error } = await supabase
    .from('review_reports')
    .insert({ reporter_id: reporterId, [reportColumn]: reviewId, reason });
  // Reporting the same review twice changes nothing
  if (error && error.code !== UNIQUE_VIOLATION) return { outcome: null, error };
  return { outcome: 'reported', error: null };
}
