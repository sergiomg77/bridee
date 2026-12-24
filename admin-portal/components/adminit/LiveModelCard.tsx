'use client';

import { useState } from 'react';
import logger from '@/lib/logger';
import { switchLiveModel, type LiveModel, type TryOnModel } from '@/lib/tryonLab';

interface LiveModelCardProps {
  models: TryOnModel[];
  live: LiveModel;
  loadError: string | null;
  getToken: () => Promise<string | null>;
  onSwitched: (live: LiveModel) => void;
}

export default function LiveModelCard({ models, live, loadError, getToken, onSwitched }: LiveModelCardProps) {
  const [picked, setPicked] = useState(live.model);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const current = models.find((m) => m.id === live.model);
  const pickedModel = models.find((m) => m.id === picked);
  const changed = picked !== live.model;

  async function save() {
    setError(null);
    setSaving(true);
    const token = await getToken();
    if (!token) {
      setSaving(false);
      return;
    }
    const { data, error: saveError } = await switchLiveModel(token, picked);
    setSaving(false);
    if (saveError || !data) {
      logger.error('LiveModelCard: switch failed', saveError);
      setError(saveError ?? 'Could not switch the model');
      return;
    }
    onSwitched(data);
  }

  return (
    <section className="bg-white rounded-2xl border-2 border-[#C9A96E] p-5 space-y-4">
      <div>
        <p className="text-xs font-medium text-gray-500">The app is using this model now</p>
        <p className="text-xl font-semibold text-gray-800">{current?.label ?? live.model}</p>
        <p className="text-xs text-gray-400 break-all">
          {live.model}
          {live.switchedAt
            ? ` · switched ${new Date(live.switchedAt).toLocaleString()}`
            : ' · server default, nobody has switched it yet'}
        </p>
      </div>

      {loadError && (
        <p className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
          The saved choice could not be read, so the model above is the server&apos;s fallback. ({loadError})
        </p>
      )}

      <div>
        <label htmlFor="live-model" className="block text-xs text-gray-400 mb-1">
          Switch the app to
        </label>
        <div className="flex flex-wrap gap-3">
          <select
            id="live-model"
            value={picked}
            disabled={saving}
            onChange={(e) => setPicked(e.target.value)}
            className="flex-1 min-w-56 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#C9A96E]/40"
          >
            {!current && <option value={live.model}>{live.model}</option>}
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!changed || saving}
            onClick={() => void save()}
            className="px-4 py-2 rounded-lg bg-[#C9A96E] text-white text-sm font-semibold hover:bg-[#b8945a] transition disabled:opacity-40 disabled:hover:bg-[#C9A96E]"
          >
            {saving ? 'Switching…' : 'Make it live'}
          </button>
        </div>
        {pickedModel && <p className="mt-2 text-xs text-gray-400">{pickedModel.note}</p>}
        {changed && (
          <p className="mt-1 text-xs text-gray-500">Every new try-on in the app will use it. Test it below first.</p>
        )}
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</div>
      )}
    </section>
  );
}
