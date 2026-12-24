import { supabase } from '../lib/supabase';

export async function getUserEmailMap(): Promise<Map<string, string>> {
  const { data, error } = await supabase.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  const map = new Map<string, string>();
  for (const user of data.users) {
    map.set(user.id, user.email ?? '');
  }
  return map;
}
