import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  FileArchive,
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
  resizeImageWithTarget,
  validateImageFiles
} from './shared/imageUtils';
import type { FitMode, OutputFormat, PdfPageSize } from './shared/imageUtils';
import type { ToolProps } from './shared/types';
import {
  ErrorNote,
  Field,
  INFO_NOTE_CLASS,
  INPUT_CLASS,
  PRIMARY_BUTTON,
  ProgressBar,
  Panel,
  SECONDARY_BUTTON,
  SUCCESS_BUTTON,
  SuccessNote
} from './shared/ToolUi';
import {
  PHOTO_PRESETS,
  UNIT_LABELS,
  UNIT_OPTIONS,
  pixelsToUnit,
  unitToPixels
} from './shared/units';
import type { Unit } from './shared/units';
import CustomNumberSelect from './shared/CustomNumberSelect';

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

type TargetUnit = 'KB' | 'MB';

const DPI_OPTIONS = [72, 96, 150, 200, 300, 600];
const MAX_OUTPUT_PX = 12000;
const FIT_MODES: FitMode[] = ['contain', 'cover', 'stretch'];
const QUALITY_FORMATS: OutputFormat[] = ['jpeg', 'jpg', 'webp', 'pdf'];
const PDF_PAGE_SIZES: Array<{ value: PdfPageSize; en: string; hi: string }> = [
  { value: 'auto', en: 'Auto (image size at DPI)', hi: 'Auto (DPI के अनुसार इमेज साइज़)' },
  { value: 'a4', en: 'A4', hi: 'A4' },
  { value: 'letter', en: 'Letter', hi: 'Letter' }
];

const FIT_NOTES: Record<FitMode, { en: string; hi: string }> = {
  contain: {
    en: 'Full image stays inside the box. Ratio is safe; empty space is padded.',
    hi: 'पूरी इमेज बॉक्स के अंदर रहती है। अनुपात सुरक्षित, खाली जगह भरी जाती है।'
  },
  cover: {
    en: 'The box is filled completely. Ratio is safe; extra edges are cropped.',
    hi: 'बॉक्स पूरा भरता है। अनुपात सुरक्षित, बाहरी किनारे कट जाते हैं।'
  },
  stretch: {
    en: 'Exact width × height. Ratio can break and the photo may look stretched.',
    hi: 'सटीक चौड़ाई × ऊंचाई। अनुपात टूट सकता है, फोटो खिंची लग सकती है।'
  }
};

const FORMAT_NOTES: Record<OutputFormat, { en: string; hi: string }> = {
  jpeg: { en: 'JPG: lossy, small file. Empty area becomes white.', hi: 'JPG: लॉस्टी, छोटी फ़ाइल। खाली जगह सफ़ेद होगी।' },
  jpg: { en: 'JPEG is the same encoder as JPG; only the file extension changes.', hi: 'JPEG और JPG एक ही एन्कोडर है; सिर्फ़ extension बदलता है।' },
  png: { en: 'PNG: lossless. Transparency is preserved where supported.', hi: 'PNG: लॉसलेस। जहाँ संभव हो पारदर्शिता बनी रहती है।' },
  webp: { en: 'WebP: modern format with good quality at small size.', hi: 'WebP: आधुनिक फॉर्मेट, छोटे साइज़ में अच्छी क्वालिटी।' },
  gif: { en: 'GIF: single frame only. Animation is not preserved.', hi: 'GIF: सिर्फ़ एक फ्रेम। Animation सेव नहीं होता।' },
  bmp: { en: 'BMP: lossless, but usually a much larger file.', hi: 'BMP: लॉसलेस, पर फ़ाइल अक्सर बड़ी होती है।' },
  pdf: { en: 'PDF: single page. The photo becomes a page image, not selectable text.', hi: 'PDF: एक पेज। फोटो पेज की इमेज बनेगी, चयन योग्य टेक्स्ट नहीं।' }
};

function itemId() {
  return `resize-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function ImageResizeTool({ language, onBack }: ToolProps) {
  const tr = (en: string, hi: string) => (language === 'HI' ? hi : en);
  const [items, setItems] = useState<QueueItem[]>([]);
  const [presetId, setPresetId] = useState('custom');
  const [unit, setUnit] = useState<Unit>('px');
  const [width, setWidth] = useState('600');
  const [height, setHeight] = useState('600');
  const [dpi, setDpi] = useState(72);
  const [lockAspect, setLockAspect] = useState(false);
  const [fit, setFit] = useState<FitMode>('contain');
  const [format, setFormat] = useState<OutputFormat>('jpeg');
  const [quality, setQuality] = useState(0.9);
  const [pdfPageSize, setPdfPageSize] = useState<PdfPageSize>('auto');
  const [useTarget, setUseTarget] = useState(false);
  const [targetSize, setTargetSize] = useState('');
  const [targetUnit, setTargetUnit] = useState<TargetUnit>('KB');
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingIndex, setProcessingIndex] = useState(0);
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

  const preview = useMemo(() => {
    const pixelWidth = unitToPixels(Number(width), unit, dpi);
    const pixelHeight = unitToPixels(Number(height), unit, dpi);
    if (pixelWidth < 1 || pixelHeight < 1) {
      return tr('Enter a valid width and height.', 'सही चौड़ाई और ऊंचाई दर्ज करें।');
    }
    if (pixelWidth > MAX_OUTPUT_PX || pixelHeight > MAX_OUTPUT_PX) {
      return tr('Maximum output is 12000 px per side.', 'अधिकतम आउटपुट हर तरफ़ 12000 px है।');
    }
    const physical = unit === 'px'
      ? ''
      : ` · ${pixelsToUnit(pixelWidth, unit, dpi)} × ${pixelsToUnit(pixelHeight, unit, dpi)} ${UNIT_LABELS[unit]} @ ${dpi} DPI`;
    return `Output: ${pixelWidth} × ${pixelHeight} px${physical}`;
  }, [width, height, unit, dpi, tr]);

  const targetBytes = useMemo(() => {
    if (!useTarget) return null;
    const value = Number(targetSize);
    if (!Number.isFinite(value) || value <= 0) return null;
    return Math.round(value * (targetUnit === 'MB' ? 1024 * 1024 : 1024));
  }, [useTarget, targetSize, targetUnit]);

  const onWidthChange = (value: string) => {
    setPresetId('custom');
    setWidth(value);
    if (!lockAspect) return;
    const pixelWidth = unitToPixels(Number(value), unit, dpi);
    if (pixelWidth < 1) return;
    setHeight(String(pixelsToUnit(clampInt(pixelWidth / sourceAspectRef.current), unit, dpi)));
  };

  const onHeightChange = (value: string) => {
    setPresetId('custom');
    setHeight(value);
    if (!lockAspect) return;
    const pixelHeight = unitToPixels(Number(value), unit, dpi);
    if (pixelHeight < 1) return;
    setWidth(String(pixelsToUnit(clampInt(pixelHeight * sourceAspectRef.current), unit, dpi)));
  };

  const onUnitChange = (nextUnit: Unit) => {
    const pixelWidth = unitToPixels(Number(width), unit, dpi);
    const pixelHeight = unitToPixels(Number(height), unit, dpi);
    setUnit(nextUnit);
    setPresetId('custom');
    if (pixelWidth > 0 && pixelHeight > 0) {
      setWidth(String(pixelsToUnit(pixelWidth, nextUnit, dpi)));
      setHeight(String(pixelsToUnit(pixelHeight, nextUnit, dpi)));
    }
  };

  const applyPreset = (nextId: string) => {
    setPresetId(nextId);
    if (nextId === 'custom') return;
    const preset = PHOTO_PRESETS.find(entry => entry.id === nextId);
    if (!preset) return;
    setUnit(preset.unit);
    setWidth(String(preset.width));
    setHeight(String(preset.height));
    setDpi(preset.dpi);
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
    setProcessingIndex(0);
  };

  const processAll = async () => {
    if (!items.length || isProcessing) return;
    const rawWidth = unitToPixels(Number(width), unit, dpi);
    const rawHeight = unitToPixels(Number(height), unit, dpi);
    if (rawWidth < 1 || rawHeight < 1) {
      setError(tr('Enter a valid width and height.', 'सही चौड़ाई और ऊंचाई दर्ज करें।'));
      return;
    }
    if (rawWidth > MAX_OUTPUT_PX || rawHeight > MAX_OUTPUT_PX) {
      setError(tr('Maximum output is 12000 px per side.', 'अधिकतम आउटपुट हर तरफ़ 12000 px है।'));
      return;
    }
    const targetWidth = clampInt(rawWidth);
    const targetHeight = clampInt(rawHeight);
    if (useTarget && !targetBytes) {
      setError(tr('Enter a valid KB or MB target.', 'सही KB या MB टारगेट दर्ज करें।'));
      return;
    }
    setIsProcessing(true);
    setError('');
    setProcessingIndex(0);
    for (let index = 0; index < items.length; index += 1) {
      const item = items[index];
      setProcessingIndex(index + 1);
      setItems(previous => previous.map(entry => (
        entry.id === item.id ? { ...entry, status: 'processing', error: undefined } : entry
      )));
      try {
        const result = await resizeImageWithTarget(item.file, {
          width: targetWidth,
          height: targetHeight,
          fit,
          format,
          quality,
          dpi,
          pdfPageSize,
          targetBytes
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
                error: processError instanceof Error ? processError.message : 'Could not resize this image.'
              }
            : entry
        )));
      }
    }
    setProcessingIndex(0);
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
  const missedCount = items.filter(item => item.result?.targetMissed).length;
  const hasQuality = QUALITY_FORMATS.includes(format);

  return (
    <ToolShell
      title={tr('Image Resize', 'इमेज रीसाइज़')}
      subtitle={tr(
        'Exact size in px, inch, cm, mm, pt or pica. Choose DPI, format and target KB/MB.',
        'px, inch, cm, mm, pt या pica में सटीक साइज़। DPI, फॉर्मेट और KB/MB टारगेट चुनें।'
      )}
      icon={<Scaling className="h-5 w-5" />}
      language={language}
      onBack={onBack}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <Panel>
            <p className="text-xs font-black text-white">{tr('1 · Add images', '1 · इमेज जोड़ें')}</p>
            <FileDropZone
              accept={IMAGE_ACCEPT}
              multiple
              onFiles={files => void addFiles(files)}
              disabled={isProcessing || items.length >= MAX_IMAGE_FILES}
              title={tr('Drop images here or click to choose', 'इमेज यहाँ ड्रॉप करें या क्लिक करके चुनें')}
              hint={tr('JPG, PNG or WebP · up to 10 images · 25 MB each', 'JPG, PNG या WebP · 10 इमेज तक · हर एक 25 MB तक')}
              icon={<Scaling className="h-5 w-5" />}
            />
          </Panel>

          {items.length > 0 && (
            <Panel>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-black text-white">
                  2 · {items.length} {tr('image(s) selected', 'इमेज चुनी गई')}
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
                        {item.result && ` → ${item.result.width} × ${item.result.height} px · ${formatBytes(item.result.size)}`}
                      </p>
                      {item.error && <p className="mt-0.5 text-[10px] font-semibold text-rose-300">{item.error}</p>}
                      {item.result?.targetMissed && (
                        <p className="mt-0.5 text-[10px] font-semibold text-amber-300">
                          {tr('Target not reached — honest final size shown.', 'टारगेट नहीं मिला — सच्चा अंतिम साइज़ दिखाया गया है।')}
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
            <p className="text-xs font-black text-white">{tr('3 · Size & units', '3 · साइज़ और यूनिट')}</p>
            <Field label={tr('Quick preset', 'क्विक प्रीसेट')}>
              <select value={presetId} onChange={event => applyPreset(event.target.value)} className={INPUT_CLASS}>
                <option value="custom">{tr('Custom', 'कस्टम')}</option>
                {PHOTO_PRESETS.map(preset => (
                  <option key={preset.id} value={preset.id}>{preset.label}</option>
                ))}
              </select>
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label={tr('Unit', 'यूनिट')} hint={tr('pt = point, pc = pica', 'pt = point, pc = pica')}>
                <select
                  value={unit}
                  onChange={event => onUnitChange(event.target.value as Unit)}
                  className={INPUT_CLASS}
                >
                  {UNIT_OPTIONS.map(option => (
                    <option key={option} value={option}>{UNIT_LABELS[option]}</option>
                  ))}
                </select>
              </Field>
              <CustomNumberSelect
                value={dpi}
                onChange={next => {
                  setDpi(next);
                  setPresetId('custom');
                }}
                options={DPI_OPTIONS}
                language={language}
                label={tr('DPI', 'DPI')}
                hint={tr('Ignored for plain px', 'सादे px में असर नहीं')}
                optionLabel={option => `${option} DPI`}
                customMin={24}
                customMax={1200}
                customStep={1}
                customUnit="DPI"
                customLabel={tr('Custom DPI', 'कस्टम DPI')}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label={`${tr('Width', 'चौड़ाई')} (${UNIT_LABELS[unit]})`}>
                <input
                  type="number"
                  min={0.01}
                  inputMode="decimal"
                  value={width}
                  onChange={event => onWidthChange(event.target.value)}
                  className={INPUT_CLASS}
                />
              </Field>
              <Field label={`${tr('Height', 'ऊंचाई')} (${UNIT_LABELS[unit]})`}>
                <input
                  type="number"
                  min={0.01}
                  inputMode="decimal"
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

            <p className="rounded-xl border border-fuchsia-500/20 bg-fuchsia-500/10 px-3 py-2 font-mono text-[11px] font-bold text-fuchsia-200">
              {preview}
            </p>
          </Panel>

          <Panel>
            <p className="text-xs font-black text-white">{tr('4 · Fit mode', '4 · फिट मोड')}</p>
            <div className="grid grid-cols-3 gap-2">
              {FIT_MODES.map(mode => {
                const label = mode === 'contain'
                  ? tr('Fit inside', 'अंदर फिट')
                  : mode === 'cover'
                    ? tr('Fill & crop', 'भरें + क्रॉप')
                    : tr('Stretch', 'स्ट्रेच');
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setFit(mode)}
                    className={`inline-flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-bold transition ${
                      fit === mode
                        ? 'border-fuchsia-400/50 bg-fuchsia-500/15 text-fuchsia-200'
                        : 'border-slate-700 bg-slate-950 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {fit === mode && <Check className="h-3.5 w-3.5" />}
                    {label}
                  </button>
                );
              })}
            </div>
            <p className={INFO_NOTE_CLASS}>{tr(FIT_NOTES[fit].en, FIT_NOTES[fit].hi)}</p>
          </Panel>

          <Panel>
            <p className="text-xs font-black text-white">{tr('5 · Output settings', '5 · आउटपुट सेटिंग्स')}</p>
            <Field label={tr('Format', 'फॉर्मेट')}>
              <select
                value={format}
                onChange={event => setFormat(event.target.value as OutputFormat)}
                className={INPUT_CLASS}
              >
                {(Object.keys(IMAGE_FORMAT_META) as OutputFormat[]).map(option => (
                  <option key={option} value={option}>{IMAGE_FORMAT_META[option].label}</option>
                ))}
              </select>
            </Field>

            {hasQuality && (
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
                  onChange={event => setQuality(Number(event.target.value))}
                  className="w-full accent-fuchsia-500"
                />
              </label>
            )}

            {format === 'pdf' && (
              <Field label={tr('PDF page size', 'PDF पेज साइज़')}>
                <select
                  value={pdfPageSize}
                  onChange={event => setPdfPageSize(event.target.value as PdfPageSize)}
                  className={INPUT_CLASS}
                >
                  {PDF_PAGE_SIZES.map(option => (
                    <option key={option.value} value={option.value}>{tr(option.en, option.hi)}</option>
                  ))}
                </select>
              </Field>
            )}

            <p className={INFO_NOTE_CLASS}>{tr(FORMAT_NOTES[format].en, FORMAT_NOTES[format].hi)}</p>
          </Panel>

          <Panel>
            <p className="text-xs font-black text-white">{tr('6 · Target & action', '6 · टारगेट और कार्रवाई')}</p>
            <label className="flex items-center gap-2 text-[11px] font-bold text-slate-300">
              <input
                type="checkbox"
                checked={useTarget}
                onChange={event => setUseTarget(event.target.checked)}
                className="h-4 w-4 accent-fuchsia-500"
              />
              {tr('Set target output size', 'आउटपुट साइज़ तय करें')}
            </label>

            {useTarget && (
              <div className="grid grid-cols-2 gap-3">
                <Field label={tr('Target size', 'टारगेट साइज़')}>
                  <input
                    type="number"
                    min={1}
                    inputMode="numeric"
                    value={targetSize}
                    onChange={event => setTargetSize(event.target.value)}
                    placeholder="50"
                    className={INPUT_CLASS}
                  />
                </Field>
                <Field label={tr('Unit', 'यूनिट')}>
                  <select
                    value={targetUnit}
                    onChange={event => setTargetUnit(event.target.value as TargetUnit)}
                    className={INPUT_CLASS}
                  >
                    <option value="KB">KB</option>
                    <option value="MB">MB</option>
                  </select>
                </Field>
              </div>
            )}

            <p className="text-[10px] leading-relaxed text-slate-500">
              {tr(
                'Target offline: quality and pixels are reduced step by step. If unreachable, the real size is shown — never a fake number.',
                'टारगेट ऑफ़लाइन: क्वालिटी और पिक्सेल चरण दर चरण घटते हैं। न मिले तो सच्चा साइज़ दिखेगा — नकली आंकड़ा नहीं।'
              )}
            </p>

            {isProcessing && (
              <ProgressBar
                value={(processingIndex / Math.max(items.length, 1)) * 100}
                label={tr(`Resizing ${processingIndex} of ${items.length}…`, `रीसाइज़ हो रहा है ${processingIndex} / ${items.length}…`)}
              />
            )}

            <button
              type="button"
              disabled={!items.length || isProcessing}
              onClick={() => void processAll()}
              className={`${PRIMARY_BUTTON} w-full`}
            >
              {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Scaling className="h-4 w-4" />}
              {isProcessing ? tr('Resizing…', 'रीसाइज़ हो रहा है…') : tr('Resize images', 'इमेज रीसाइज़ करें')}
            </button>

            {doneCount > 0 && (
              <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3">
                <SuccessNote>
                  {tr(
                    `${doneCount} image(s) resized. Exact output size is shown in the list.`,
                    `${doneCount} इमेज तैयार हैं। सच्चा आउटपुट साइज़ सूची में दिख रहा है।`
                  )}
                </SuccessNote>
                {missedCount > 0 && (
                  <p className="text-[10px] font-semibold text-amber-300">
                    {tr(
                      `${missedCount} image(s) could not reach the target — showing the best real size we could make.`,
                      `${missedCount} इमेज टारगेट तक नहीं पहुँचीं — जो सबसे अच्छा सच्चा साइज़ बना, वही दिख रहा है।`
                    )}
                  </p>
                )}
                <button type="button" onClick={() => void downloadAll()} className={`${SUCCESS_BUTTON} w-full`}>
                  {doneCount > 1 ? <FileArchive className="h-4 w-4" /> : <Download className="h-4 w-4" />}
                  {doneCount > 1 ? tr('Download all (ZIP)', 'सभी डाउनलोड करें (ZIP)') : tr('Download image', 'इमेज डाउनलोड करें')}
                </button>
              </div>
            )}
          </Panel>

          {error && <ErrorNote>{error}</ErrorNote>}
        </div>
      </div>
    </ToolShell>
  );
}
