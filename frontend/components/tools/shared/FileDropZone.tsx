import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Upload } from 'lucide-react';

export default function FileDropZone({
  accept,
  multiple = false,
  onFiles,
  title,
  hint,
  disabled = false,
  icon
}: {
  accept: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  title: string;
  hint?: string;
  disabled?: boolean;
  icon?: ReactNode;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const openPicker = () => {
    if (!disabled) inputRef.current?.click();
  };

  return (
    <>
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        onClick={openPicker}
        onKeyDown={event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openPicker();
          }
        }}
        onDragOver={event => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={event => {
          event.preventDefault();
          setDragging(false);
        }}
        onDrop={event => {
          event.preventDefault();
          setDragging(false);
          if (disabled) return;
          const files = Array.from(event.dataTransfer.files || []);
          if (files.length) onFiles(files);
        }}
        className={`flex min-h-44 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition ${
          disabled
            ? 'cursor-not-allowed border-slate-800 bg-slate-900/40 opacity-60'
            : dragging
              ? 'border-fuchsia-400 bg-fuchsia-500/10'
              : 'border-slate-700 bg-slate-900/70 hover:border-fuchsia-400/60 hover:bg-slate-900'
        }`}
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-fuchsia-500/15 text-fuchsia-300">
          {icon || <Upload className="h-5 w-5" />}
        </div>
        <div>
          <p className="text-sm font-bold text-white">{title}</p>
          {hint && <p className="mt-1 text-[11px] text-slate-400">{hint}</p>}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={event => {
          const files = Array.from(event.target.files || []);
          if (files.length) onFiles(files);
          event.target.value = '';
        }}
      />
    </>
  );
}
