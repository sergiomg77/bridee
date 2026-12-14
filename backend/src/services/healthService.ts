import { supabase } from '../lib/supabase';
import { logger } from '../lib/logger';

const DB_CHECK_TIMEOUT_MS = 5000;

export interface DbHealth {
  ok: boolean;
  latencyMs: number;
  error: string | null;
}

// Runs a cheap head-only count against a small table to prove the API can reach Supabase
// with its current URL and service role key.
export async function checkDatabase(): Promise<DbHealth> {
  const started = Date.now();

  const query = supabase
    .from('marketplace_categories')
    .select('id', { count: 'exact', head: true })
    .limit(1);

  const timeout = new Promise<{ error: { message: string } }>((resolve) => {
    setTimeout(
      () => resolve({ error: { message: `database check timed out after ${DB_CHECK_TIMEOUT_MS}ms` } }),
      DB_CHECK_TIMEOUT_MS
    );
  });

  try {
    const { error } = await Promise.race([query, timeout]);
    const latencyMs = Date.now() - started;
    if (error) {
      logger.error('Health check: database unreachable', error);
      return { ok: false, latencyMs, error: error.message || 'database query failed' };
    }
    return { ok: true, latencyMs, error: null };
  } catch (err) {
    const latencyMs = Date.now() - started;
    logger.error('Health check: database check threw', err);
    return { ok: false, latencyMs, error: err instanceof Error ? err.message : 'database check failed' };
  }
}
