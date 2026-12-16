'use client';

import { useRef, type ChangeEvent } from 'react';

interface PhotoSlotProps {
  label: string;
  hint?: string;
  previewUrl: string | null;
  onPick: (file: File) => void;
  onClear?: () => void;
}

export default function PhotoSlot({ label, hint, previewUrl, onPick, onClear }: PhotoSlotProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) onPick(file);
    e.target.value = '';
  }

  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="relative w-28 aspect-[3/4] rounded-xl border-2 border-dashed border-gray-200 bg-white hover:border-[#C9A96E] transition overflow-hidden flex items-center justify-center"
      >
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- local blob preview, next/image can't optimise it
          <img src={previewUrl} alt={label} className="absolute inset-0 w-full h-full object-contain bg-gray-50" />
        ) : (
          <span className="text-xs text-gray-400 px-3 text-center">Click to upload</span>
        )}
      </button>
      {hint && <p className="text-[11px] text-gray-400 w-28">{hint}</p>}
      {previewUrl && onClear && (
        <button type="button" onClick={onClear} className="text-[11px] text-gray-400 hover:text-red-400 text-left">
          Remove
        </button>
      )}
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleChange} />
    </div>
  );
}
