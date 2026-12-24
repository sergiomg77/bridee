'use client';

import { useState } from 'react';

export interface LabRun {
  id: string;
  imageUrl: string | null;
  error: string | null;
  model: string;
  modelLabel: string;
  usesPrompt: boolean;
  aspectRatio: string;
  prompt: string;
  elapsedMs: number;
  startedAt: Date;
}

interface LabResultCardProps {
  run: LabRun;
  onUsePrompt: (prompt: string) => void;
}

export default function LabResultCard({ run, onUsePrompt }: LabResultCardProps) {
  const [showPrompt, setShowPrompt] = useState(false);
  const label = run.usesPrompt ? `${run.modelLabel} · ${run.aspectRatio}` : run.modelLabel;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden flex flex-col">
      {run.imageUrl ? (
        <a href={run.imageUrl} target="_blank" rel="noreferrer" className="block bg-gray-50">
          {/* eslint-disable-next-line @next/next/no-img-element -- data URL result, next/image can't optimise it */}
          <img src={run.imageUrl} alt="Try-on result" className="w-full max-h-[520px] object-contain" />
        </a>
      ) : (
        <div className="p-4 bg-red-50 text-sm text-red-700">{run.error ?? 'No image returned'}</div>
      )}
      <div className="p-3 space-y-2 text-xs text-gray-500">
        <div className="flex justify-between gap-2">
          <span className="font-medium text-gray-700 break-all">{label}</span>
          <span className="whitespace-nowrap">{(run.elapsedMs / 1000).toFixed(1)} s</span>
        </div>
        <p className="break-all">{run.model}</p>
        <p>{run.startedAt.toLocaleTimeString()}</p>
        <div className="flex flex-wrap gap-3">
          {run.usesPrompt && (
            <>
              <button type="button" onClick={() => setShowPrompt((s) => !s)} className="text-[#C9A96E] hover:underline">
                {showPrompt ? 'Hide prompt' : 'Show prompt'}
              </button>
              <button type="button" onClick={() => onUsePrompt(run.prompt)} className="text-[#C9A96E] hover:underline">
                Use this prompt
              </button>
            </>
          )}
          {run.imageUrl && (
            <a href={run.imageUrl} download={`tryon-${run.id}.png`} className="text-[#C9A96E] hover:underline">
              Download
            </a>
          )}
        </div>
        {showPrompt && (
          <pre className="whitespace-pre-wrap bg-gray-50 rounded-lg p-2 text-[11px] text-gray-600 max-h-64 overflow-auto">
            {run.prompt}
          </pre>
        )}
      </div>
    </div>
  );
}
