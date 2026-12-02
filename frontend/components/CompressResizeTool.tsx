import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Image as ImageIcon,
  Loader2,
  Lock,
  RefreshCw,
  Unlock,
  Upload,
  X
} from 'lucide-react';

type Language = 'EN' | 'HI';
type OutputFormat = 'jpeg' | 'png' | 'webp';

type SourceImage = {
  file: File;
  url: string;
  width: number;
  height: number;
  size: number;
  name: string;
  type: string;
};

type ProcessedImage = {
  url: string;
  width: number;
  height: number;
  size: number;
  format: OutputFormat;
};

const FORMAT_META: Record<OutputFormat, { mime: string; ext: string; label: string }> = {
  jpeg: { mime: 'image/jpeg', ext: 'jpg', label: 'JPG' },
  png: { mime: 'image/png', ext: 'png', label: 'PNG' },
  webp: { mime: 'image/webp', ext: 'webp', label: 'WebP' }
};

const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function clampDimension(value: number) {
  if (!Number.isFinite(value)) return 1;
  return Math.min(12000, Math.max(1, Math.round(value)));
}

function extensionOf(name: string) {
  const index = name.lastIndexOf('.');
  return index > 0 ? name.slice(index + 1).toLowerCase() : '';
}

function baseNameOf(name: string) {
  const index = name.lastIndexOf('.');
  return index > 0 ? name.slice(0, index) : name;
}

function formatForSource(type: string): OutputFormat {
  if (type === 'image/png') return 'png';
  if (type === 'image/webp') return 'webp';
  return 'jpeg';
}

export default function CompressResizeTool({
  language,
  onClose
}: {
  language: Language;
  onClose: () => void;
}) {
  const tr = (en: string, hi: string) => (language === 'HI' ? hi : en);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const sourceImageRef = useRef<HTMLImageElement | null>(null);
  const sourceUrlRef = useRef('');
  const resultUrlRef = useRef('');

  const [source, setSource] = useState<SourceImage | null>(null);
  const [result, setResult] = useState<ProcessedImage | null>(null);
  const [targetWidth, setTargetWidth] = useState('');
  const [targetHeight, setTargetHeight] = useState('');
  const [lockAspect, setLockAspect] = useState(true);
  const [quality, setQuality] = useState(0.8);
  const [format, setFormat] = useState<OutputFormat>('jpeg');
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');

  const releaseSourceUrl = () => {
    if (sourceUrlRef.current) {
      URL.revokeObjectURL(sourceUrlRef.current);
      sourceUrlRef.current = '';
    }
  };

  const releaseResultUrl = () => {
    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = '';
    }
  };

  useEffect(() => {
    return () => {
      if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    };
  }, []);

  const reset = () => {
    releaseSourceUrl();
    releaseResultUrl();
    sourceImageRef.current = null;
    setSource(null);
    setResult(null);
    setTargetWidth('');
    setTargetHeight('');
    setQuality(0.8);
    setFormat('jpeg');
    setError('');
    setIsDragging(false);
    if (inputRef.current) inputRef.current.value = '';
  };

  const loadFile = (file: File) => {
    setError('');
    if (!ACCEPTED_TYPES.has(file.type)) {
      setError(tr(
        'Please choose a JPG, PNG or WebP image.',
        'कृपया JPG, PNG या WebP इमेज चुनें।'
      ));
      return;
    }
    if (file.size === 0) {
      setError(tr('This file is empty.', 'यह फ़ाइल खाली है।'));
      return;
    }

    releaseSourceUrl();
    releaseResultUrl();
    sourceImageRef.current = null;
    setResult(null);
    setError('');

    const url = URL.createObjectURL(file);
    sourceUrlRef.current = url;
    const image = new Image();
    image.onload = () => {
      sourceImageRef.current = image;
      setSource({
        file,
        url,
        width: image.naturalWidth,
        height: image.naturalHeight,
        size: file.size,
        name: file.name,
        type: file.type
      });
      setTargetWidth(String(image.naturalWidth));
      setTargetHeight(String(image.naturalHeight));
      setFormat(formatForSource(file.type));
    };
    image.onerror = () => {
      releaseSourceUrl();
      sourceImageRef.current = null;
      setSource(null);
      setError(tr(
        'This image could not be read. Please try another file.',
        'यह इमेज पढ़ी नहीं जा सकी। कृपया दूसरी फ़ाइल चुनें।'
      ));
    };
    image.src = url;
  };

  const handleFiles = (files: FileList | File[] | null) => {
    if (!files || !files.length) return;
    if (files.length > 1) {
      setError(tr(
        'One image is processed at a time. The first selected image is loaded.',
        'एक समय पर एक ही इमेज प्रोसेस होती है। पहली चुनी गई इमेज लोड की गई है।'
      ));
    }
    loadFile(files[0]);
  };

  const onWidthChange = (value: string) => {
    setTargetWidth(value);
    if (!lockAspect || !source) return;
    const next = Number(value);
    if (!Number.isFinite(next) || next <= 0) return;
    setTargetHeight(String(clampDimension(next * (source.height / source.width))));
  };

  const onHeightChange = (value: string) => {
    setTargetHeight(value);
    if (!lockAspect || !source) return;
    const next = Number(value);
    if (!Number.isFinite(next) || next <= 0) return;
    setTargetWidth(String(clampDimension(next * (source.width / source.height))));
  };

  const processImage = async () => {
    if (!source || !sourceImageRef.current || isProcessing) return;
    const image = sourceImageRef.current;
    const width = clampDimension(Number(targetWidth) || source.width);
    const height = clampDimension(Number(targetHeight) || source.height);
    const meta = FORMAT_META[format];

    setIsProcessing(true);
    setError('');
    try {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas is not available in this browser.');
      if (format === 'jpeg') {
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, width, height);
      }
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      context.drawImage(image, 0, 0, width, height);

      const blob = await new Promise<Blob | null>(resolve => {
        canvas.toBlob(resolve, meta.mime, format === 'png' ? undefined : quality);
      });
      if (!blob) throw new Error('The browser could not encode this image.');

      releaseResultUrl();
      const url = URL.createObjectURL(blob);
      resultUrlRef.current = url;
      setResult({ url, width, height, size: blob.size, format });
    } catch (processError) {
      setError(processError instanceof Error
        ? processError.message
        : tr('The image could not be processed.', 'इमेज प्रोसेस नहीं हो सकी।'));
    } finally {
      setIsProcessing(false);
    }
  };

  const download = () => {
    if (!source || !result) return;
    const meta = FORMAT_META[result.format];
    const link = document.createElement('a');
    link.href = result.url;
    link.download = `${baseNameOf(source.name)}-${result.width}x${result.height}.${meta.ext}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const savings = source && result && source.size > 0
    ? Math.round((1 - result.size / source.size) * 100)
    : 0;

  return (
    <section className="w-full rounded-3xl border border-fuchsia-500/25 bg-slate-950/95 p-4 sm:p-6 shadow-2xl shadow-fuchsia-950/20 text-left">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-fuchsia-400/30 bg-fuchsia-500/15 text-fuchsia-300">
            <ImageIcon className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-black text-white">
              {tr('Compress & Resize Image', 'इमेज कंप्रेस और रीसाइज़ करें')}
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {tr(
                'Runs fully in your browser. Nothing is uploaded to any server.',
                'पूरी प्रोसेसिंग आपके ब्राउज़र में होती है। कोई फ़ाइल सर्वर पर अपलोड नहीं होती।'
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-300 transition hover:bg-slate-800 hover:text-white"
          aria-label={tr('Close tool', 'टूल बंद करें')}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          {!source ? (
            <div
              role="button"
              tabIndex={0}
              onClick={() => inputRef.current?.click()}
              onKeyDown={event => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  inputRef.current?.click();
                }
              }}
              onDragOver={event => {
                event.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={event => {
                event.preventDefault();
                setIsDragging(false);
              }}
              onDrop={event => {
                event.preventDefault();
                setIsDragging(false);
                handleFiles(event.dataTransfer.files);
              }}
              className={`flex min-h-48 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition ${
                isDragging
                  ? 'border-fuchsia-400 bg-fuchsia-500/10'
                  : 'border-slate-700 bg-slate-900/70 hover:border-fuchsia-400/60 hover:bg-slate-900'
              }`}
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-fuchsia-500/15 text-fuchsia-300">
                <Upload className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">
                  {tr('Drop an image here or click to choose', 'इमेज यहाँ ड्रॉप करें या क्लिक करके चुनें')}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {tr('JPG, PNG or WebP · processed locally', 'JPG, PNG या WebP · लोकल प्रोसेसिंग')}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-white" title={source.name}>{source.name}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {source.width} × {source.height} px · {formatBytes(source.size)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="shrink-0 rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-[11px] font-bold text-slate-200 transition hover:bg-slate-800"
                >
                  {tr('Change', 'बदलें')}
                </button>
              </div>
              <div className="flex min-h-32 items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-[repeating-conic-gradient(#0f172a_0%_25%,#111827_0%_50%)] bg-[length:18px_18px]">
                <img src={source.url} alt={tr('Original image preview', 'मूल इमेज प्रीव्यू')} className="max-h-56 max-w-full object-contain" />
              </div>
            </div>
          )}

          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={event => {
              handleFiles(event.target.files);
              event.target.value = '';
            }}
          />

          {source && (
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                  {tr('Width (px)', 'चौड़ाई (px)')}
                </span>
                <input
                  type="number"
                  min={1}
                  max={12000}
                  inputMode="numeric"
                  value={targetWidth}
                  onChange={event => onWidthChange(event.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm font-bold text-white outline-none transition focus:border-fuchsia-400"
                />
              </label>
              <label className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                  {tr('Height (px)', 'ऊंचाई (px)')}
                </span>
                <input
                  type="number"
                  min={1}
                  max={12000}
                  inputMode="numeric"
                  value={targetHeight}
                  onChange={event => onHeightChange(event.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm font-bold text-white outline-none transition focus:border-fuchsia-400"
                />
              </label>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-300">
                <span>{tr('Output format', 'आउटपुट फ़ॉर्मेट')}</span>
                <select
                  value={format}
                  onChange={event => setFormat(event.target.value as OutputFormat)}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs font-bold text-white outline-none focus:border-fuchsia-400"
                >
                  <option value="jpeg">JPG</option>
                  <option value="png">PNG</option>
                  <option value="webp">WebP</option>
                </select>
              </label>
              <button
                type="button"
                onClick={() => setLockAspect(value => !value)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-bold transition ${
                  lockAspect
                    ? 'border-fuchsia-400/40 bg-fuchsia-500/15 text-fuchsia-200'
                    : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                }`}
                title={tr('Keep original aspect ratio', 'मूल अनुपात बनाए रखें')}
              >
                {lockAspect ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                <span>{tr('Lock ratio', 'अनुपात लॉक')}</span>
              </button>
            </div>

            <label className={`block space-y-1.5 ${format === 'png' ? 'opacity-50' : ''}`}>
              <span className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wide text-slate-400">
                <span>{tr('Quality', 'क्वालिटी')}</span>
                <span className="font-mono text-fuchsia-300">{Math.round(quality * 100)}%</span>
              </span>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={quality}
                disabled={format === 'png'}
                onChange={event => setQuality(Number(event.target.value))}
                className="w-full accent-fuchsia-500"
              />
              {format === 'png' && (
                <span className="block text-[10px] text-slate-500">
                  {tr('PNG is lossless, so the quality slider does not apply.', 'PNG लॉसलेस है, इसलिए क्वालिटी स्लाइडर लागू नहीं होता।')}
                </span>
              )}
            </label>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={!source || isProcessing}
                onClick={() => void processImage()}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-purple-600 px-4 py-2.5 text-xs font-black text-white shadow-lg shadow-fuchsia-950/30 transition hover:from-fuchsia-500 hover:to-purple-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4" />}
                <span>{isProcessing ? tr('Processing…', 'प्रोसेस हो रहा है…') : tr('Compress & Resize', 'कंप्रेस और रीसाइज़')}</span>
              </button>
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs font-bold text-slate-300 transition hover:bg-slate-800"
              >
                <RefreshCw className="h-4 w-4" />
                <span>{tr('Reset', 'रीसेट')}</span>
              </button>
            </div>
          </div>

          {error && (
            <p className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </p>
          )}

          {result && source ? (
            <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-black text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{tr('Ready to download', 'डाउनलोड के लिए तैयार')}</span>
                </p>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                  {savings > 0
                    ? tr(`${savings}% smaller`, `${savings}% छोटा`)
                    : tr('No size reduction', 'साइज़ कम नहीं हुआ')}
                </span>
              </div>
              <div className="flex min-h-32 items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
                <img src={result.url} alt={tr('Processed image preview', 'प्रोसेस की गई इमेज प्रीव्यू')} className="max-h-56 max-w-full object-contain" />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
                <span>
                  {result.width} × {result.height} px · {formatBytes(result.size)}
                </span>
                <span className="text-slate-500">
                  {tr('Original', 'मूल')}: {formatBytes(source.size)}
                </span>
              </div>
              <button
                type="button"
                onClick={download}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-black text-white shadow-lg shadow-emerald-950/30 transition hover:bg-emerald-500"
              >
                <Download className="h-4 w-4" />
                <span>{tr('Download image', 'इमेज डाउनलोड करें')}</span>
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/40 px-4 py-6 text-center">
              <p className="text-xs font-semibold text-slate-400">
                {tr('Your compressed preview and exact size will appear here.', 'कंप्रेस की गई प्रीव्यू और सही साइज़ यहाँ दिखेगी।')}
              </p>
              <p className="mt-1 text-[10px] text-slate-500">
                {tr('No login required. Files never leave this device.', 'लॉगिन ज़रूरी नहीं। फ़ाइलें इस डिवाइस से बाहर नहीं जातीं।')}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
