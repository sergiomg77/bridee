import { supabase } from '../lib/supabase';
import { LikePeriod, LikeRow, RankedLikes, periodStart, rankLikes } from './likeRanking';

// Supabase returns at most 1000 rows per request, so likes are read page by page
const PAGE_SIZE = 1000;

export async function getLikeRanking(
  period: LikePeriod
): Promise<{ data: RankedLikes[] | null; error: { message: string } | null }> {
  const since = periodStart(period, new Date());
  const likes: LikeRow[] = [];

  for (let from = 0; ; from += PAGE_SIZE) {
    let query = supabase
      .from('user_swipes')
      .select('boutique_dress_id, created_at')
      .eq('direction', 'like')
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (since) query = query.gte('created_at', since);

    const { data, error } = await query;
    if (error) return { data: null, error };

    likes.push(...(data as LikeRow[]));
    if (data.length < PAGE_SIZE) return { data: rankLikes(likes), error: null };
  }
}
