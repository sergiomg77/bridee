import { supabase } from '../lib/supabase';
import { logger } from '../lib/logger';
import { defaultModel, isTryOnModel } from './tryonModels';

const SETTINGS_ID = 1;

export interface LiveModel {
  model: string;
  // When an admin last switched it; null while the server default is in use
  switchedAt: string | null;
}

interface ServiceResult<T> {
  data: T | null;
  error: string | null;
}

// Last choice read or saved, so a database hiccup doesn't change the model mid-day
let lastKnown: LiveModel | null = null;

function serverDefault(): LiveModel {
  return { model: defaultModel(process.env), switchedAt: null };
}

async function readLiveModel(): Promise<ServiceResult<LiveModel>> {
  const { data, error } = await supabase
    .from('tryon_settings')
    .select('model, updated_at')
    .eq('id', SETTINGS_ID)
    .maybeSingle();

  if (error) return { data: null, error: error.message };

  const row = data as { model: string; updated_at: string } | null;
  if (row && !isTryOnModel(row.model)) {
    logger.warn(`tryon_settings holds an unknown model "${row.model}", using the server default`);
  }
  lastKnown = row && isTryOnModel(row.model) ? { model: row.model, switchedAt: row.updated_at } : serverDefault();
  return { data: lastKnown, error: null };
}

// What try-ons run on right now. Never fails: a bride's try-on shouldn't break because a setting couldn't be read.
export async function getLiveModel(): Promise<LiveModel & { error: string | null }> {
  const { data, error } = await readLiveModel();
  if (data) return { ...data, error: null };
  const fallback = lastKnown ?? serverDefault();
  logger.error(`Could not read tryon_settings, using ${fallback.model}: ${error ?? 'unknown error'}`);
  return { ...fallback, error };
}

export async function setLiveModel(model: string, adminId: string): Promise<ServiceResult<LiveModel>> {
  const switchedAt = new Date().toISOString();
  const { error } = await supabase
    .from('tryon_settings')
    .upsert({ id: SETTINGS_ID, model, updated_by: adminId, updated_at: switchedAt });

  if (error) return { data: null, error: error.message };
  lastKnown = { model, switchedAt };
  return { data: lastKnown, error: null };
}
