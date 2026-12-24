import { supabase } from '../lib/supabase';
import { DbError } from './reviewTables';

// Keeps the id list short enough for the request URL
const CHUNK_SIZE = 100;

// The profile name of each user; users without one are left out
export async function getAuthorNames(
  userIds: string[]
): Promise<{ data: Map<string, string> | null; error: DbError | null }> {
  const ids = [...new Set(userIds)];
  const chunks: string[][] = [];
  for (let i = 0; i < ids.length; i += CHUNK_SIZE) chunks.push(ids.slice(i, i + CHUNK_SIZE));

  const results = await Promise.all(
    chunks.map((chunk) => supabase.from('profiles').select('id, full_name').in('id', chunk))
  );

  const names = new Map<string, string>();
  for (const { data, error } of results) {
    if (error) return { data: null, error };
    for (const row of data as Array<{ id: string; full_name: string | null }>) {
      const name = row.full_name?.trim();
      if (name) names.set(row.id, name);
    }
  }
  return { data: names, error: null };
}
