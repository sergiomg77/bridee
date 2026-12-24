// Ranks dresses by likes. Every like is a row in user_swipes, one per bride and dress, dated when she liked it.

export type LikeRow = { boutique_dress_id: string; created_at: string };

export type LikePeriod = 'week' | 'month' | 'all';

export type RankedLikes = { boutique_dress_id: string; likes: number };

const PERIOD_DAYS: Record<Exclude<LikePeriod, 'all'>, number> = { week: 7, month: 30 };

export function isLikePeriod(value: unknown): value is LikePeriod {
  return value === 'week' || value === 'month' || value === 'all';
}

// Start of the last 7 or 30 days; null means no limit
export function periodStart(period: LikePeriod, now: Date): string | null {
  if (period === 'all') return null;
  return new Date(now.getTime() - PERIOD_DAYS[period] * 24 * 60 * 60 * 1000).toISOString();
}

// Most liked first; on a tie, the dress liked most recently comes first
export function rankLikes(rows: LikeRow[]): RankedLikes[] {
  const byDress = new Map<string, { likes: number; latest: number }>();
  for (const { boutique_dress_id, created_at } of rows) {
    const entry = byDress.get(boutique_dress_id) ?? { likes: 0, latest: 0 };
    entry.likes += 1;
    entry.latest = Math.max(entry.latest, Date.parse(created_at));
    byDress.set(boutique_dress_id, entry);
  }
  return [...byDress.entries()]
    .sort(([, a], [, b]) => b.likes - a.likes || b.latest - a.latest)
    .map(([boutique_dress_id, { likes }]) => ({ boutique_dress_id, likes }));
}

// Puts database rows, which come back in any order, into ranking order; missing dresses are left out
export function inRankOrder<T extends { id: string }>(ranked: RankedLikes[], rows: T[]): Array<{ row: T; likes: number }> {
  const byId = new Map(rows.map((row) => [row.id, row]));
  return ranked.flatMap(({ boutique_dress_id, likes }) => {
    const row = byId.get(boutique_dress_id);
    return row ? [{ row, likes }] : [];
  });
}
