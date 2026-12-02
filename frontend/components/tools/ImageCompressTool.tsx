import { useEffect, useRef, useState } from 'react';
import {
  Download,
  FileArchive,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Trash2
} from 'lucide-react';
import ToolShell from './shared/ToolShell';
import FileDropZone from './shared/FileDropZone';
import {
  IMAGE_ACCEPT,
  IMAGE_FORMAT_META,
  MAX_IMAGE_FILES,
  baseNameOf,
  canvasToBlob,
  drawImageToCanvas,
  downloadBlob,
  downloadZip,
  formatBytes,
  loadImageFromBlob,
  validateImageFiles
} from './shared/imageUtils';
import type { OutputFormat } from './shared/imageUtils';
import type { ToolProps } from './shared/types';
import {
  ErrorNote,
  Field,
  INPUT_CLASS,
  PRIMARY_BUTTON,
  Panel,
  SECONDARY_BUTTON,
  SUCCESS_BUTTON,
  SuccessNote
} from './shared/ToolUi';

type QueueItem = {
  id: string;
  file: File;
  previewUrl: string;
  width: number;
  height: number;
  status: 'ready' | 'processing' | 'done' | 'error';
  error?: string;
  result?: {
    blob: Blob;
    url: string;
    width: number;
    height: number;
    size: number;
    format: OutputFormat;
    targetMissed: boolean;
  };
};

type Preset = {
  id: string;
  label: string;
  width: number;
  height: number;
  targetKb: string;
};

const PRESETS: Preset[] = [
  { id: 'custom', label: 'Keep original dimensions', width: 0, height: 0, targetKb: '' },
  { id: 'govt-photo', label: 'Govt Photo · 200 × 230 px', width: 200, height: 230, targetKb: '50' },
  { id: 'signature', label: 'Signature · 140 × 60 px', width: 140, height: 60, targetKb: '20' },
  { id: 'passport', label: 'Passport · 413 × 531 px', width: 413, height: 531, targetKb: '200' },
  { id: 'square', label: 'Square · 600 × 600 px', width: 600, height: 600, targetKb: '100' }
];

function itemId() {
  return `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

async function compressImage(
  file: File,
  options: {
    width: number;
    height: number;
    format: OutputFormat;
    quality: number;
    targetBytes: number | null;
  }
) {
  const image = await loadImageFromBlob(file);
  const width = options.width || image.naturalWidth;
  const height = options.height || image.naturalHeight;
  const fit = options.width && options.height ? 'cover' : 'stretch';
  const meta = IMAGE_FORMAT_META[options.format];
  const background = options.format === 'jpeg' ? '#ffffff' : undefined;

  const baseCanvas = drawImageToCanvas(image, width, height, fit, background);
  const encode = (canvas: HTMLCanvasElement, quality: number) =>
    canvasToBlob(canvas, meta.mime, options.format === 'png' ? undefined : quality);

  let finalCanvas = baseCanvas;
  let blob = await encode(baseCanvas, options.quality);
  let usedQuality = options.quality;
  let targetMissed = false;

  if (options.targetBytes) {
    if (options.format !== 'png') {
      let low = 0.05;
      let high = 1;
      let best: Blob | null = null;
      let bestQuality = options.quality;
      for (let step = 0; step < 8; step += 1) {
        const mid = (low + high) / 2;
        const candidate = await encode(baseCanvas, mid);
        if (candidate.size <= options.targetBytes) {
          best = candidate;
          bestQuality = mid;
          low = mid;
        } else {
          high = mid;
        }
      }
      if (best) {
        blob = best;
        usedQuality = bestQuality;
      }
    }

    if (blob.size > options.targetBytes) {
      let scale = 1;
      for (let step = 0; step < 8; step += 1) {
        scale *= 0.88;
        const nextWidth = Math.max(40, Math.round(baseCanvas.width * scale));
        const nextHeight = Math.max(40, Math.round(baseCanvas.height * scale));
        const scaledCanvas = drawImageToCanvas(image, nextWidth, nextHeight, fit, background);
        const candidate = await encode(scaledCanvas, Math.min(usedQuality, 0.82));
        if (candidate.size < blob.size) {
          blob = candidate;
          finalCanvas = scaledCanvas;
        }
        if (blob.size <= options.targetBytes) break;
      }
    }

    targetMissed = blob.size > options.targetBytes;
  }

  return {
    blob,
    width: finalCanvas.width,
    height: finalCanvas.height,
    format: options.format,
    targetMissed
  };
}

export default function ImageCompressTool({ language, onBack }: ToolProps) {
  const tr = (en: string, hi: string) => (language === 'HI' ? hi : en);
  const [items, setItems] = useState<QueueItem[]>([]);
  const [presetId, setPresetId] = useState('custom');
  const [format, setFormat] = useState<OutputFormat>('jpeg');
  const [quality, setQuality] = useState(0.82);
  const [targetKb, setTargetKb] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const urlsRef = useRef<Set<string>>(new Set());

  const makeUrl = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    urlsRef.current.add(url);
    return url;
  };

  const revokeUrl = (url: string) => {
    URL.revokeObjectURL(url);
    urlsRef.current.delete(url);
  };

  useEffect(() => {
    const urls = urlsRef.current;
    return () => {
      urls.forEach(url => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const preset = PRESETS.find(entry => entry.id === presetId) || PRESETS[0];

  const applyPreset = (nextId: string) => {
    setPresetId(nextId);
    const next = PRESETS.find(entry => entry.id === nextId);
    if (!next) return;
    setTargetKb(next.targetKb);
    if (next.id !== 'custom') setFormat('jpeg');
  };

  const addFiles = async (files: File[]) => {
    setError('');
    const { accepted, errors } = validateImageFiles(files);
    const available = Math.max(0, MAX_IMAGE_FILES - items.length);
    if (accepted.length > available) {
      errors.push(`Only ${MAX_IMAGE_FILES} images can be added at a time.`);
    }
    const nextFiles = accepted.slice(0, available);
    if (!nextFiles.length) {
      setError(errors.join(' ') || tr('No image selected.', 'कोई इमेज नहीं चुनी गई।'));
      return;
    }

    const loaded: QueueItem[] = [];
    for (const file of nextFiles) {
      try {
        const image = await loadImageFromBlob(file);
        loaded.push({
          id: itemId(),
          file,
          previewUrl: makeUrl(file),
          width: image.naturalWidth,
          height: image.naturalHeight,
          status: 'ready'
        });
      } catch {
        errors.push(`${file.name}: could not be read.`);
      }
    }
    setItems(previous => [...previous, ...loaded].slice(0, MAX_IMAGE_FILES));
    if (errors.length) setError(errors.join(' '));
  };

  const removeItem = (id: string) => {
    setItems(previous => {
      const target = previous.find(item => item.id === id);
      if (target) {
        revokeUrl(target.previewUrl);
        if (target.result) revokeUrl(target.result.url);
      }
      return previous.filter(item => item.id !== id);
    });
  };

  const reset = () => {
    items.forEach(item => {
      revokeUrl(item.previewUrl);
      if (item.result) revokeUrl(item.result.url);
    });
    setItems([]);
    setError('');
    setPresetId('custom');
    setFormat('jpeg');
    setQuality(0.82);
    setTargetKb('');
  };

  const processAll = async () => {
    if (!items.length || isProcessing) return;
    setIsProcessing(true);
    setError('');
    const targetBytes = targetKb.trim() ? Math.max(1, Number(targetKb) * 1024) : null;
    const options = {
      width: preset.width,
      height: preset.height,
      format,
      quality,
      targetBytes: targetBytes && Number.isFinite(targetBytes) ? targetBytes : null
    };

    for (const item of items) {
      setItems(previous => previous.map(entry => (
        entry.id === item.id ? { ...entry, status: 'processing', error: undefined } : entry
      )));
      try {
        const result = await compressImage(item.file, options);
        const resultUrl = makeUrl(result.blob);
        setItems(previous => previous.map(entry => {
          if (entry.id !== item.id) return entry;
          if (entry.result) revokeUrl(entry.result.url);
          return {
            ...entry,
            status: 'done',
            result: {
              blob: result.blob,
              url: resultUrl,
              width: result.width,
              height: result.height,
              size: result.blob.size,
              format: result.format,
              targetMissed: result.targetMissed
            }
          };
        }));
      } catch (processError) {
        setItems(previous => previous.map(entry => (
          entry.id === item.id
            ? {
                ...entry,
                status: 'error',
                error: processError instanceof Error ? processError.message : 'Could not process this image.'
              }
            : entry
        )));
      }
    }
    setIsProcessing(false);
  };

  const downloadItem = (item: QueueItem) => {
    if (!item.result) return;
    const meta = IMAGE_FORMAT_META[item.result.format];
    downloadBlob(
      item.result.blob,
      `${baseNameOf(item.file.name)}-compressed-${item.result.width}x${item.result.height}.${meta.ext}`
    );
  };

  const downloadAll = async () => {
    const done = items.filter(item => item.result);
    if (!done.length) return;
    if (done.length === 1) {
      downloadItem(done[0]);
      return;
    }
    await downloadZip(
      done.map(item => {
        const meta = IMAGE_FORMAT_META[item.result!.format];
        return {
          name: `${baseNameOf(item.file.name)}-${item.result!.width}x${item.result!.height}.${meta.ext}`,
          blob: item.result!.blob
        };
      }),
      'compressed-images.zip'
    );
  };

  const doneCount = items.filter(item => item.status === 'done').length;

  return (
    <ToolShell
      title={tr('Image Compress', 'इमेज कंप्रेस')}
      subtitle={tr(
        'Reduce photo size or hit an exact KB target — inside your browser.',
        'फोटो का साइज़ कम करें या सटीक KB टारगेट पाएँ — पूरा काम ब्राउज़र में।'
      )}
      icon={<ImageIcon className="h-5 w-5" />}
      language={language}
      onBack={onBack}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <FileDropZone
            accept={IMAGE_ACCEPT}
            multiple
            onFiles={files => void addFiles(files)}
            disabled={isProcessing || items.length >= MAX_IMAGE_FILES}
            title={tr('Drop images here or click to choose', 'इमेज यहाँ ड्रॉप करें या क्लिक करके चुनें')}
            hint={tr('JPG, PNG or WebP · up to 10 images · 25 MB each', 'JPG, PNG या WebP · 10 इमेज तक · हर एक 25 MB तक')}
          />

          {items.length > 0 && (
            <Panel>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-black text-white">
                  {items.length} {tr('image(s) selected', 'इमेज चुनी गई')}
                </p>
                <button type="button" onClick={reset} className={SECONDARY_BUTTON}>
                  <RefreshCw className="h-3.5 w-3.5" />
                  {tr('Clear', 'हटाएँ')}
                </button>
              </div>
              <div className="space-y-2">
                {items.map(item => (
                  <div key={item.id} className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-2">
                    <img
                      src={item.result?.url || item.previewUrl}
                      alt=""
                      className="h-12 w-12 shrink-0 rounded-lg border border-slate-800 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-bold text-white" title={item.file.name}>{item.file.name}</p>
                      <p className="text-[10px] text-slate-400">
                        {item.width} × {item.height} px · {formatBytes(item.file.size)}
                        {item.result && ` → ${formatBytes(item.result.size)}`}
                      </p>
                      {item.error && <p className="mt-0.5 text-[10px] font-semibold text-rose-300">{item.error}</p>}
                      {item.result?.targetMissed && (
                        <p className="mt-0.5 text-[10px] font-semibold text-amber-300">
                          {tr('Target KB not reached — showing the smallest real size.', 'टारगेट KB नहीं मिला — सच में मिली सबसे छोटी साइज़ दिख रही है।')}
                        </p>
                      )}
                    </div>
                    {item.status === 'processing' && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-fuchsia-300" />}
                    {item.status === 'done' && (
                      <button
                        type="button"
                        onClick={() => downloadItem(item)}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                        aria-label={tr('Download', 'डाउनलोड')}
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      disabled={isProcessing}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-400 transition hover:text-rose-300"
                      aria-label={tr('Remove', 'हटाएँ')}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </Panel>
          )}
        </div>

        <div className="space-y-3">
          <Panel>
            <Field label={tr('Preset', 'प्रीसेट')}>
              <select value={presetId} onChange={event => applyPreset(event.target.value)} className={INPUT_CLASS}>
                {PRESETS.map(entry => (
                  <option key={entry.id} value={entry.id}>{entry.label}</option>
                ))}
              </select>
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label={tr('Output format', 'आउटपुट फॉर्मेट')}>
                <select
                  value={format}
                  onChange={event => setFormat(event.target.value as OutputFormat)}
                  className={INPUT_CLASS}
                >
                  <option value="jpeg">JPG</option>
                  <option value="png">PNG</option>
                  <option value="webp">WebP</option>
                </select>
              </Field>
              <Field label={tr('Target size (KB)', 'टारगेट साइज़ (KB)')} hint={tr('Blank = quality only', 'खाली = सिर्फ क्वालिटी')}>
                <input
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={targetKb}
                  onChange={event => setTargetKb(event.target.value)}
                  placeholder="50"
                  className={INPUT_CLASS}
                />
              </Field>
            </div>

            <label className="block space-y-1.5">
              <span className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wide text-slate-400">
                <span>{tr('Quality', 'क्वालिटी')}</span>
                <span className="font-mono text-fuchsia-300">{Math.round(quality * 100)}%</span>
              </span>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.02}
                value={quality}
                disabled={format === 'png'}
                onChange={event => setQuality(Number(event.target.value))}
                className="w-full accent-fuchsia-500"
              />
              {format === 'png' && (
                <span className="block text-[10px] text-slate-500">
                  {tr('PNG is lossless; use JPG/WebP for smaller files.', 'PNG लॉसलेस है; छोटी फ़ाइल के लिए JPG/WebP चुनें।')}
                </span>
              )}
            </label>

            <button
              type="button"
              disabled={!items.length || isProcessing}
              onClick={() => void processAll()}
              className={`${PRIMARY_BUTTON} w-full`}
            >
              {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4" />}
              {isProcessing ? tr('Compressing…', 'कंप्रेस हो रहा है…') : tr('Compress images', 'इमेज कंप्रेस करें')}
            </button>
          </Panel>

          {error && <ErrorNote>{error}</ErrorNote>}

          {doneCount > 0 && (
            <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3">
              <SuccessNote>
                {tr(`${doneCount} image(s) ready. Exact sizes are shown in the list.`, `${doneCount} इमेज तैयार हैं। सही साइज़ सूची में दिख रहा है।`)}
              </SuccessNote>
              <button type="button" onClick={() => void downloadAll()} className={`${SUCCESS_BUTTON} w-full`}>
                {doneCount > 1 ? <FileArchive className="h-4 w-4" /> : <Download className="h-4 w-4" />}
                {doneCount > 1
                  ? tr('Download all (ZIP)', 'सभी डाउनलोड करें (ZIP)')
                  : tr('Download image', 'इमेज डाउनलोड करें')}
              </button>
              <p className="text-[10px] leading-relaxed text-slate-400">
                {tr(
                  'If the target size cannot be reached, the tool shows the honest best possible size instead of a fake number.',
                  'अगर टारगेट साइज़ नहीं मिला, तो टूल नकली आंकड़े की जगह सच में मिली सबसे छोटी साइज़ दिखाता है।'
                )}
              </p>
            </div>
          )}
        </div>
      </div>
    </ToolShell>
  );
}
