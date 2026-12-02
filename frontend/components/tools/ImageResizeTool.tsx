import { useEffect, useRef, useState } from 'react';
import {
  Download,
  FileArchive,
  Image as ImageIcon,
  Loader2,
  Lock,
  RefreshCw,
  Scaling,
  Trash2,
  Unlock
} from 'lucide-react';
import ToolShell from './shared/ToolShell';
import FileDropZone from './shared/FileDropZone';
import {
  IMAGE_ACCEPT,
  IMAGE_FORMAT_META,
  MAX_IMAGE_FILES,
  baseNameOf,
  clampInt,
  downloadBlob,
  downloadZip,
  formatBytes,
  loadImageFromBlob,
  transformImage,
  validateImageFiles
} from './shared/imageUtils';
import type { FitMode, OutputFormat } from './shared/imageUtils';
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
  };
};

const RESIZE_PRESETS = [
  { label: 'Custom', width: '', height: '' },
  { label: 'Govt Photo 200 × 230', width: '200', height: '230' },
  { label: 'Signature 140 × 60', width: '140', height: '60' },
  { label: 'Passport 413 × 531', width: '413', height: '531' },
  { label: 'Square 600 × 600', width: '600', height: '600' },
  { label: 'HD 1080 × 1080', width: '1080', height: '1080' }
];

function itemId() {
  return `resize-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function ImageResizeTool({ language, onBack }: ToolProps) {
  const tr = (en: string, hi: string) => (language === 'HI' ? hi : en);
  const [items, setItems] = useState<QueueItem[]>([]);
  const [width, setWidth] = useState('600');
  const [height, setHeight] = useState('600');
  const [lockAspect, setLockAspect] = useState(false);
  const [fit, setFit] = useState<FitMode>('contain');
  const [format, setFormat] = useState<OutputFormat>('jpeg');
  const [quality, setQuality] = useState(0.9);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const urlsRef = useRef<Set<string>>(new Set());
  const sourceAspectRef = useRef(1);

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

  const onWidthChange = (value: string) => {
    setWidth(value);
    if (!lockAspect) return;
    const next = Number(value);
    if (!Number.isFinite(next) || next <= 0) return;
    setHeight(String(clampInt(next / sourceAspectRef.current)));
  };

  const onHeightChange = (value: string) => {
    setHeight(value);
    if (!lockAspect) return;
    const next = Number(value);
    if (!Number.isFinite(next) || next <= 0) return;
    setWidth(String(clampInt(next * sourceAspectRef.current)));
  };

  const addFiles = async (files: File[]) => {
    setError('');
    const { accepted, errors } = validateImageFiles(files);
    const available = Math.max(0, MAX_IMAGE_FILES - items.length);
    if (accepted.length > available) errors.push(`Only ${MAX_IMAGE_FILES} images can be added at a time.`);
    const nextFiles = accepted.slice(0, available);
    if (!nextFiles.length) {
      setError(errors.join(' ') || tr('No image selected.', 'कोई इमेज नहीं चुनी गई।'));
      return;
    }
    const loaded: QueueItem[] = [];
    for (const file of nextFiles) {
      try {
        const image = await loadImageFromBlob(file);
        if (!items.length && !loaded.length) {
          sourceAspectRef.current = image.naturalWidth / image.naturalHeight;
        }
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
    setIsProcessing(false);
  };

  const processAll = async () => {
    if (!items.length || isProcessing) return;
    const targetWidth = clampInt(Number(width));
    const targetHeight = clampInt(Number(height));
    if (!Number.isFinite(Number(width)) || !Number.isFinite(Number(height)) || targetWidth < 1 || targetHeight < 1) {
      setError(tr('Enter a valid width and height in pixels.', 'सही चौड़ाई और ऊंचाई पिक्सेल में दर्ज करें।'));
      return;
    }
    setIsProcessing(true);
    setError('');
    for (const item of items) {
      setItems(previous => previous.map(entry => (
        entry.id === item.id ? { ...entry, status: 'processing', error: undefined } : entry
      )));
      try {
        const result = await transformImage(item.file, {
          width: targetWidth,
          height: targetHeight,
          fit,
          background: format === 'jpeg' ? '#ffffff' : undefined,
          format,
          quality
        });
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
              format: result.format
            }
          };
        }));
      } catch (processError) {
        setItems(previous => previous.map(entry => (
          entry.id === item.id
            ? {
                ...entry,
                status: 'error',
                error: processError instanceof Error ? processError.message : 'Could not resize this image.'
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
      `${baseNameOf(item.file.name)}-${item.result.width}x${item.result.height}.${meta.ext}`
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
      'resized-images.zip'
    );
  };

  const doneCount = items.filter(item => item.status === 'done').length;

  return (
    <ToolShell
      title={tr('Image Resize', 'इमेज रीसाइज़')}
      subtitle={tr(
        'Set exact width and height for one or many photos, then download.',
        'एक या कई फोटो की सटीक चौड़ाई-ऊंचाई सेट करें और डाउनलोड करें।'
      )}
      icon={<Scaling className="h-5 w-5" />}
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
            hint={tr('JPG, PNG or WebP · up to 10 images', 'JPG, PNG या WebP · 10 इमेज तक')}
          />

          {items.length > 0 && (
            <Panel>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-black text-white">{items.length} {tr('image(s)', 'इमेज')}</p>
                <button type="button" onClick={reset} className={SECONDARY_BUTTON}>
                  <RefreshCw className="h-3.5 w-3.5" />
                  {tr('Clear', 'हटाएँ')}
                </button>
              </div>
              <div className="space-y-2">
                {items.map(item => (
                  <div key={item.id} className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-2">
                    <img src={item.result?.url || item.previewUrl} alt="" className="h-12 w-12 shrink-0 rounded-lg border border-slate-800 object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-bold text-white" title={item.file.name}>{item.file.name}</p>
                      <p className="text-[10px] text-slate-400">
                        {item.width} × {item.height} px · {formatBytes(item.file.size)}
                        {item.result && ` → ${item.result.width} × ${item.result.height} px · ${formatBytes(item.result.size)}`}
                      </p>
                      {item.error && <p className="mt-0.5 text-[10px] font-semibold text-rose-300">{item.error}</p>}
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
            <Field label={tr('Quick preset', 'क्विक प्रीसेट')}>
              <select
                className={INPUT_CLASS}
                value={`${width}x${height}`}
                onChange={event => {
                  const [nextWidth, nextHeight] = event.target.value.split('x');
                  setWidth(nextWidth);
                  setHeight(nextHeight);
                }}
              >
                {RESIZE_PRESETS.map(entry => (
                  <option key={`${entry.width}x${entry.height}`} value={`${entry.width}x${entry.height}`}>
                    {entry.label}
                  </option>
                ))}
              </select>
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label={tr('Width (px)', 'चौड़ाई (px)')}>
                <input
                  type="number"
                  min={1}
                  max={12000}
                  inputMode="numeric"
                  value={width}
                  onChange={event => onWidthChange(event.target.value)}
                  className={INPUT_CLASS}
                />
              </Field>
              <Field label={tr('Height (px)', 'ऊंचाई (px)')}>
                <input
                  type="number"
                  min={1}
                  max={12000}
                  inputMode="numeric"
                  value={height}
                  onChange={event => onHeightChange(event.target.value)}
                  className={INPUT_CLASS}
                />
              </Field>
            </div>

            <button
              type="button"
              onClick={() => setLockAspect(value => !value)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-bold transition ${
                lockAspect
                  ? 'border-fuchsia-400/40 bg-fuchsia-500/15 text-fuchsia-200'
                  : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {lockAspect ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
              {tr('Keep first image ratio', 'पहली इमेज का अनुपात रखें')}
            </button>

            <div className="grid grid-cols-2 gap-3">
              <Field label={tr('Fit mode', 'फिट मोड')}>
                <select value={fit} onChange={event => setFit(event.target.value as FitMode)} className={INPUT_CLASS}>
                  <option value="contain">{tr('Fit inside (no crop)', 'फिट (क्रॉप नहीं)')}</option>
                  <option value="cover">{tr('Fill & crop', 'भरें और क्रॉप करें')}</option>
                  <option value="stretch">{tr('Stretch', 'स्ट्रेच')}</option>
                </select>
              </Field>
              <Field label={tr('Format', 'फॉर्मेट')}>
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
            </label>

            <button
              type="button"
              disabled={!items.length || isProcessing}
              onClick={() => void processAll()}
              className={`${PRIMARY_BUTTON} w-full`}
            >
              {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Scaling className="h-4 w-4" />}
              {isProcessing ? tr('Resizing…', 'रीसाइज़ हो रहा है…') : tr('Resize images', 'इमेज रीसाइज़ करें')}
            </button>
          </Panel>

          {error && <ErrorNote>{error}</ErrorNote>}

          {doneCount > 0 && (
            <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3">
              <SuccessNote>
                {tr(`${doneCount} image(s) resized to exact dimensions.`, `${doneCount} इमेज सटीक साइज़ में तैयार हैं।`)}
              </SuccessNote>
              <button type="button" onClick={() => void downloadAll()} className={`${SUCCESS_BUTTON} w-full`}>
                {doneCount > 1 ? <FileArchive className="h-4 w-4" /> : <Download className="h-4 w-4" />}
                {doneCount > 1 ? tr('Download all (ZIP)', 'सभी डाउनलोड करें (ZIP)') : tr('Download image', 'इमेज डाउनलोड करें')}
              </button>
            </div>
          )}
        </div>
      </div>
    </ToolShell>
  );
}
