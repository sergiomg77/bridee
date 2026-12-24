'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase';
import logger from '@/lib/logger';
import {
  fetchLabDefaults,
  fileToLabImage,
  runLabTryOn,
  type LabDefaults,
  type LabImage,
  type LiveModel,
} from '@/lib/tryonLab';
import LiveModelCard from './LiveModelCard';
import PhotoSlot from './PhotoSlot';
import LabResultCard, { type LabRun } from './LabResultCard';

const PROMPT_DRAFT_KEY = 'bridee-tryon-lab-prompt';
const inputClass =
  'w-full rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#C9A96E]/40';

function toDataUrl(img: LabImage): string {
  return `data:${img.mimeType};base64,${img.base64}`;
}

export default function TryOnLab() {
  const router = useRouter();
  const [defaults, setDefaults] = useState<LabDefaults | null>(null);
  const [productionPrompt, setProductionPrompt] = useState('');
  const [prompt, setPrompt] = useState('');
  const [live, setLive] = useState<LiveModel | null>(null);
  const [model, setModel] = useState('');
  const [aspectRatio, setAspectRatio] = useState('3:4');
  const [person, setPerson] = useState<LabImage | null>(null);
  const [dresses, setDresses] = useState<Array<LabImage | null>>([null]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [running, setRunning] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [runs, setRuns] = useState<LabRun[]>([]);
  const timerStart = useRef<number>(0);
  const productionPromptRef = useRef('');

  const dressImages = dresses.filter((d): d is LabImage => d !== null);
  const dressCount = Math.max(dressImages.length, 1);
  const chosenModel = defaults?.models.find((m) => m.id === model);
  const usesPrompt = chosenModel?.usesPrompt ?? true;
  const promptEdited = prompt !== productionPrompt;

  async function getToken(): Promise<string | null> {
    const supabase = createClient();
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();
    if (error) logger.error('TryOnLab: getSession failed', error);
    if (!session) {
      router.push('/login');
      return null;
    }
    return session.access_token;
  }

  // Load the production settings once, and restore any prompt draft from this browser.
  useEffect(() => {
    void (async () => {
      const token = await getToken();
      if (!token) return;
      const { data, error } = await fetchLabDefaults(token, 1);
      if (error || !data) {
        logger.error('TryOnLab: defaults failed', error);
        setLoadError(error ?? 'Could not load the production prompt');
        return;
      }
      setDefaults(data);
      productionPromptRef.current = data.prompt;
      setProductionPrompt(data.prompt);
      setLive(data.live);
      setModel(data.models.some((m) => m.id === data.live.model) ? data.live.model : (data.models[0]?.id ?? ''));
      setAspectRatio(data.aspectRatio);
      const draft = window.localStorage.getItem(PROMPT_DRAFT_KEY);
      setPrompt(draft ?? data.prompt);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Production words the prompt differently for 1 vs several dress photos: keep the reference in step.
  useEffect(() => {
    if (!defaults) return;
    void (async () => {
      const token = await getToken();
      if (!token) return;
      const { data, error } = await fetchLabDefaults(token, dressCount);
      if (error || !data) {
        logger.error('TryOnLab: prompt refresh failed', error);
        return;
      }
      const old = productionPromptRef.current;
      productionPromptRef.current = data.prompt;
      setProductionPrompt(data.prompt);
      setPrompt((current) => (current === old ? data.prompt : current));
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dressCount, defaults]);

  // Save the prompt being edited so a refresh doesn't lose it.
  useEffect(() => {
    if (!defaults) return;
    if (promptEdited) window.localStorage.setItem(PROMPT_DRAFT_KEY, prompt);
    else window.localStorage.removeItem(PROMPT_DRAFT_KEY);
  }, [prompt, promptEdited, defaults]);

  useEffect(() => {
    if (running === 0) return;
    const id = window.setInterval(() => setElapsed(Date.now() - timerStart.current), 500);
    return () => window.clearInterval(id);
  }, [running]);

  async function pick(file: File, apply: (img: LabImage) => void) {
    setFormError(null);
    const { data, error } = await fileToLabImage(file);
    if (error || !data) {
      setFormError(error ?? 'Could not read this image');
      return;
    }
    apply(data);
  }

  function setDressAt(index: number, img: LabImage | null) {
    setDresses((prev) => {
      const next = [...prev];
      next[index] = img;
      // Always keep one empty slot at the end, up to the max.
      const filled = next.filter((d): d is LabImage => d !== null);
      const max = defaults?.maxDressImages ?? 3;
      return filled.length < max ? [...filled, null] : filled;
    });
  }

  async function run() {
    setFormError(null);
    if (!person) {
      setFormError('Upload photo 1 (the bride).');
      return;
    }
    if (dressImages.length === 0) {
      setFormError('Upload at least one dress photo.');
      return;
    }
    if (usesPrompt && prompt.trim().length === 0) {
      setFormError('The prompt is empty.');
      return;
    }
    const token = await getToken();
    if (!token) return;

    const request = { model, aspectRatio, prompt };
    const startedAt = new Date();
    if (running === 0) {
      timerStart.current = Date.now();
      setElapsed(0);
    }
    setRunning((n) => n + 1);

    const { data, error } = await runLabTryOn(token, { person, dressImages, ...request });
    const result: LabRun = {
      id: `${startedAt.getTime()}`,
      imageUrl: data ? toDataUrl(data) : null,
      error,
      ...request,
      modelLabel: chosenModel?.label ?? model,
      usesPrompt,
      elapsedMs: data?.elapsedMs ?? Date.now() - startedAt.getTime(),
      startedAt,
    };
    if (error) logger.error('TryOnLab: run failed', error);
    setRuns((prev) => [result, ...prev]);
    setRunning((n) => n - 1);
  }

  if (loadError) {
    return (
      <div className="p-6">
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{loadError}</div>
      </div>
    );
  }

  if (!defaults || !live) {
    return <p className="p-6 text-sm text-gray-400">Loading…</p>;
  }

  return (
    <div className="p-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {/* Inputs */}
      <div className="space-y-5">
        <LiveModelCard
          models={defaults.models}
          live={live}
          loadError={defaults.liveError}
          getToken={getToken}
          onSwitched={setLive}
        />

        <section className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
          <div>
            <p className="text-sm font-semibold text-gray-700">Photos</p>
            <p className="text-xs text-gray-400">
              Nothing is saved: photos go to the AI and the result comes straight back here.
            </p>
          </div>
          <div className="flex flex-wrap gap-4">
            <PhotoSlot
              label="Photo 1 · Bride"
              hint="Head to feet, fitted clothes"
              previewUrl={person ? toDataUrl(person) : null}
              onPick={(f) => void pick(f, setPerson)}
              onClear={() => setPerson(null)}
            />
            {dresses.map((d, i) => (
              <PhotoSlot
                key={i}
                label={i === 0 ? 'Photo 2 · Dress' : `Dress view ${i + 1}`}
                hint={i === 0 ? 'Main dress photo' : 'Optional extra view'}
                previewUrl={d ? toDataUrl(d) : null}
                onPick={(f) => void pick(f, (img) => setDressAt(i, img))}
                onClear={() => setDressAt(i, null)}
              />
            ))}
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
          <div>
            <p className="text-sm font-semibold text-gray-700">Test a model</p>
            <p className="text-xs text-gray-400">Only for the tests on this page. It does not change the app.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label htmlFor="lab-model" className="block text-xs text-gray-400 mb-1">
                Model
              </label>
              <select id="lab-model" value={model} onChange={(e) => setModel(e.target.value)} className={inputClass}>
                {defaults.models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.id === live.model ? `${m.label} (live now)` : m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Aspect ratio</label>
              <select
                value={aspectRatio}
                disabled={!usesPrompt}
                onChange={(e) => setAspectRatio(e.target.value)}
                className={`${inputClass} disabled:bg-gray-50 disabled:text-gray-300`}
              >
                {defaults.aspectRatios.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {chosenModel && <p className="text-xs text-gray-400">{chosenModel.note}</p>}
        </section>

        <section className="bg-white rounded-2xl border border-gray-100 p-5 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-gray-700">Prompt</p>
              <p className="text-xs text-gray-400">
                {!usesPrompt
                  ? 'This model does not take a prompt.'
                  : promptEdited
                  ? 'Edited. Your draft is kept in this browser.'
                  : 'This is the prompt production uses (without catalogue facts about the dress).'}
              </p>
            </div>
            {promptEdited && (
              <button
                type="button"
                onClick={() => setPrompt(productionPrompt)}
                className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs text-gray-500 hover:bg-gray-50 whitespace-nowrap"
              >
                Reset to production
              </button>
            )}
          </div>
          <textarea
            value={prompt}
            disabled={!usesPrompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={18}
            className={`${inputClass} font-mono text-xs leading-relaxed disabled:bg-gray-50 disabled:text-gray-300`}
          />
        </section>

        {formError && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{formError}</div>
        )}

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => void run()}
            className="px-5 py-2.5 rounded-xl bg-[#C9A96E] text-white text-sm font-semibold hover:bg-[#b8945a] transition"
          >
            Run try-on
          </button>
          {running > 0 && (
            <span className="text-sm text-gray-400">
              {running > 1 ? `${running} runs` : 'Running'} · {Math.round(elapsed / 1000)} s (usually 20–60 s)
            </span>
          )}
        </div>
      </div>

      {/* Results */}
      <div className="space-y-3">
        <p className="text-sm font-semibold text-gray-700">Results {runs.length > 0 && `(${runs.length})`}</p>
        {runs.length === 0 && (
          <p className="text-sm text-gray-400">
            Results show here, newest first, so you can compare prompt variants. They are lost when you leave the page.
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          {runs.map((r) => (
            <LabResultCard key={r.id} run={r} onUsePrompt={setPrompt} />
          ))}
        </div>
      </div>
    </div>
  );
}
