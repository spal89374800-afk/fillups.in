import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  FileText,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  RotateCw,
  Trash2
} from 'lucide-react';
import ToolShell from './shared/ToolShell';
import FileDropZone from './shared/FileDropZone';
import {
  IMAGE_ACCEPT,
  baseNameOf,
  canvasToBlob,
  createCanvas,
  downloadBlob,
  formatBytes,
  loadImageFromBlob,
  isSupportedImage
} from './shared/imageUtils';
import type { ToolProps } from './shared/types';
import { UNIT_LABELS, UNIT_OPTIONS, unitToPixels } from './shared/units';
import type { Unit } from './shared/units';
import {
  ErrorNote,
  Field,
  INPUT_CLASS,
  PRIMARY_BUTTON,
  Panel,
  ProgressBar,
  SECONDARY_BUTTON,
  SUCCESS_BUTTON,
  SuccessNote
} from './shared/ToolUi';
import CustomNumberSelect from './shared/CustomNumberSelect';

const MAX_FILES = 20;
const MAX_FILE_BYTES = 25 * 1024 * 1024;

type Item = {
  id: string;
  file: File;
  url: string;
  width: number;
  height: number;
  size: number;
  rotation: number;
};

type PageSize = 'a4' | 'letter' | 'auto' | 'custom';

const PAGE_SIZE_OPTIONS: Array<{ id: PageSize; label: string }> = [
  { id: 'a4', label: 'A4' },
  { id: 'letter', label: 'Letter' },
  { id: 'auto', label: 'Auto (image aspect)' },
  { id: 'custom', label: 'Custom size' }
];

const MARGIN_OPTIONS = [
  { value: 0, label: 'No margin' },
  { value: 6, label: 'Small · 6 mm' },
  { value: 12, label: 'Medium · 12 mm' },
  { value: 20, label: 'Large · 20 mm' }
];

function itemId() {
  return `pdf-img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function mmToPoints(mm: number) {
  return (mm / 25.4) * 72;
}

function rotateCanvas(source: HTMLImageElement | HTMLCanvasElement, rotation: number) {
  const sourceWidth = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
  const sourceHeight = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
  const normalized = ((rotation % 360) + 360) % 360;
  if (!normalized) {
    const canvas = createCanvas(sourceWidth, sourceHeight);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas is not available.');
    context.drawImage(source, 0, 0);
    return canvas;
  }
  const canvas = createCanvas(
    normalized === 180 ? sourceWidth : sourceHeight,
    normalized === 180 ? sourceHeight : sourceWidth
  );
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available.');
  context.translate(canvas.width / 2, canvas.height / 2);
  context.rotate((normalized * Math.PI) / 180);
  context.drawImage(source, -sourceWidth / 2, -sourceHeight / 2);
  return canvas;
}

function cropToAspect(source: HTMLCanvasElement, aspect: number) {
  const sourceAspect = source.width / source.height;
  if (Math.abs(sourceAspect - aspect) < 0.001) return source;
  let sx = 0;
  let sy = 0;
  let sw = source.width;
  let sh = source.height;
  if (sourceAspect > aspect) {
    sw = source.height * aspect;
    sx = (source.width - sw) / 2;
  } else {
    sh = source.width / aspect;
    sy = (source.height - sh) / 2;
  }
  const canvas = createCanvas(sw, sh);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available.');
  context.drawImage(source, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export default function JpgToPdfTool({ language, onBack }: ToolProps) {
  const tr = (en: string, hi: string) => (language === 'HI' ? hi : en);
  const [items, setItems] = useState<Item[]>([]);
  const [pageSize, setPageSize] = useState<PageSize>('a4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [customUnit, setCustomUnit] = useState<Unit>('mm');
  const [customWidth, setCustomWidth] = useState('210');
  const [customHeight, setCustomHeight] = useState('297');
  const [marginMm, setMarginMm] = useState(12);
  const [fit, setFit] = useState<'contain' | 'cover'>('contain');
  const [background, setBackground] = useState('#ffffff');
  const [quality, setQuality] = useState(0.9);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ blob: Blob; size: number; pageCount: number } | null>(null);
  const urlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const urls = urlsRef.current;
    return () => urls.forEach(url => URL.revokeObjectURL(url));
  }, []);

  const addFiles = async (files: File[]) => {
    setError('');
    setResult(null);
    const available = Math.max(0, MAX_FILES - items.length);
    if (available <= 0) {
      setError(tr(`Maximum ${MAX_FILES} images are supported.`, `अधिकतम ${MAX_FILES} इमेज समर्थित हैं।`));
      return;
    }
    const errors: string[] = [];
    const loaded: Item[] = [];
    for (const file of files.slice(0, available)) {
      if (!isSupportedImage(file)) {
        errors.push(`${file.name}: only JPG, PNG or WebP.`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        errors.push(`${file.name}: larger than 25 MB.`);
        continue;
      }
      try {
        const image = await loadImageFromBlob(file);
        const url = URL.createObjectURL(file);
        urlsRef.current.add(url);
        loaded.push({
          id: itemId(),
          file,
          url,
          width: image.naturalWidth,
          height: image.naturalHeight,
          size: file.size,
          rotation: 0
        });
      } catch {
        errors.push(`${file.name}: could not be read.`);
      }
    }
    if (loaded.length) setItems(previous => [...previous, ...loaded]);
    if (files.length > available) errors.push(`Only ${MAX_FILES} images can be added.`);
    if (errors.length) setError(errors.join(' '));
  };

  const removeItem = (id: string) => {
    setItems(previous => {
      const target = previous.find(item => item.id === id);
      if (target) {
        URL.revokeObjectURL(target.url);
        urlsRef.current.delete(target.url);
      }
      return previous.filter(item => item.id !== id);
    });
    setResult(null);
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    setItems(previous => {
      const next = [...previous];
      const target = index + direction;
      if (target < 0 || target >= next.length) return previous;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setResult(null);
  };

  const rotateItem = (id: string) => {
    setItems(previous => previous.map(item => (
      item.id === id ? { ...item, rotation: (item.rotation + 90) % 360 } : item
    )));
    setResult(null);
  };

  const reset = () => {
    items.forEach(item => URL.revokeObjectURL(item.url));
    urlsRef.current.clear();
    setItems([]);
    setResult(null);
    setError('');
    setStatus('');
    setProgress(0);
  };

  const buildPdf = async () => {
    if (!items.length || isProcessing) return;
    setIsProcessing(true);
    setError('');
    setResult(null);
    setProgress(0);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const output = await PDFDocument.create();
      const margin = mmToPoints(marginMm);
      let customPageWidth = 0;
      let customPageHeight = 0;
      if (pageSize === 'custom') {
        customPageWidth = unitToPixels(Number(customWidth), customUnit, 72);
        customPageHeight = unitToPixels(Number(customHeight), customUnit, 72);
        if (!customPageWidth || !customPageHeight) {
          throw new Error('Enter a valid custom page size.');
        }
      }

      for (let index = 0; index < items.length; index += 1) {
        const item = items[index];
        setStatus(tr(`Adding image ${index + 1} of ${items.length}…`, `इमेज ${index + 1} / ${items.length} जोड़ी जा रही है…`));
        const image = await loadImageFromBlob(item.file);
        let canvas = rotateCanvas(image, item.rotation);
        const imageAspect = canvas.width / canvas.height;

        let pageWidth: number;
        let pageHeight: number;
        if (pageSize === 'a4') {
          [pageWidth, pageHeight] = orientation === 'portrait' ? [595.28, 841.89] : [841.89, 595.28];
        } else if (pageSize === 'letter') {
          [pageWidth, pageHeight] = orientation === 'portrait' ? [612, 792] : [792, 612];
        } else if (pageSize === 'custom') {
          pageWidth = customPageWidth;
          pageHeight = customPageHeight;
        } else {
          pageWidth = 595.28;
          pageHeight = pageWidth / imageAspect;
        }

        const contentWidth = Math.max(24, pageWidth - margin * 2);
        const contentHeight = Math.max(24, pageHeight - margin * 2);

        if (fit === 'cover') {
          canvas = cropToAspect(canvas, contentWidth / contentHeight);
        }

        const maxSide = Math.max(canvas.width, canvas.height);
        const scaleDown = maxSide > 3000 ? 3000 / maxSide : 1;
        const embedCanvas = createCanvas(
          Math.max(1, Math.round(canvas.width * scaleDown)),
          Math.max(1, Math.round(canvas.height * scaleDown))
        );
        const context = embedCanvas.getContext('2d');
        if (!context) throw new Error('Canvas is not available.');
        context.fillStyle = background;
        context.fillRect(0, 0, embedCanvas.width, embedCanvas.height);
        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = 'high';
        context.drawImage(canvas, 0, 0, embedCanvas.width, embedCanvas.height);
        const jpeg = await canvasToBlob(embedCanvas, 'image/jpeg', quality);
        const embedded = await output.embedJpg(new Uint8Array(await jpeg.arrayBuffer()));
        const page = output.addPage([pageWidth, pageHeight]);

        if (fit === 'cover') {
          page.drawImage(embedded, {
            x: margin,
            y: margin,
            width: contentWidth,
            height: contentHeight
          });
        } else {
          const scale = Math.min(contentWidth / embedded.width, contentHeight / embedded.height);
          const drawWidth = embedded.width * scale;
          const drawHeight = embedded.height * scale;
          page.drawImage(embedded, {
            x: margin + (contentWidth - drawWidth) / 2,
            y: margin + (contentHeight - drawHeight) / 2,
            width: drawWidth,
            height: drawHeight
          });
        }
        setProgress(Math.round(((index + 1) / items.length) * 100));
      }

      setStatus(tr('Saving PDF…', 'PDF सेव हो रही है…'));
      const saved = await output.save();
      const blob = new Blob([new Uint8Array(saved)], { type: 'application/pdf' });
      setResult({ blob, size: blob.size, pageCount: items.length });
      setStatus(tr('PDF ready.', 'PDF तैयार है।'));
    } catch (buildError) {
      setError(buildError instanceof Error ? buildError.message : 'Could not build the PDF.');
      setStatus('');
    } finally {
      setIsProcessing(false);
    }
  };

  const download = () => {
    if (!result) return;
    const firstName = items[0] ? baseNameOf(items[0].file.name) : 'images';
    downloadBlob(result.blob, `${firstName}-${result.pageCount}-pages.pdf`);
  };

  return (
    <ToolShell
      title={tr('JPG to PDF', 'JPG से PDF')}
      subtitle={tr(
        'Combine photos into one PDF with page size, margins and orientation.',
        'फोटो को एक PDF में जोड़ें — पेज साइज़, मार्जिन और ओरिएंटेशन के साथ।'
      )}
      icon={<FileText className="h-5 w-5" />}
      language={language}
      onBack={onBack}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <FileDropZone
            accept={IMAGE_ACCEPT}
            multiple
            onFiles={files => void addFiles(files)}
            disabled={isProcessing || items.length >= MAX_FILES}
            title={tr('Drop images here or click to choose', 'इमेज यहाँ ड्रॉप करें या क्लिक करें')}
            hint={tr('JPG, PNG or WebP · up to 20 images · 25 MB each', 'JPG, PNG या WebP · 20 इमेज तक · हर एक 25 MB')}
            icon={<ImageIcon className="h-5 w-5" />}
          />

          {items.length > 0 && (
            <Panel>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-black text-white">{items.length} {tr('page(s)', 'पेज')}</p>
                <button type="button" onClick={reset} disabled={isProcessing} className={SECONDARY_BUTTON}>
                  <RefreshCw className="h-3.5 w-3.5" />
                  {tr('Clear', 'हटाएँ')}
                </button>
              </div>
              <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                {items.map((item, index) => (
                  <div key={item.id} className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-2">
                    <span className="w-5 shrink-0 text-center text-[10px] font-black text-slate-500">{index + 1}</span>
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-800 bg-slate-900">
                      <img
                        src={item.url}
                        alt=""
                        className="h-full w-full object-cover"
                        style={{ transform: `rotate(${item.rotation}deg)` }}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-bold text-white" title={item.file.name}>{item.file.name}</p>
                      <p className="text-[10px] text-slate-400">
                        {item.width} × {item.height} px · {formatBytes(item.size)}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col gap-1">
                      <button
                        type="button"
                        onClick={() => moveItem(index, -1)}
                        disabled={index === 0 || isProcessing}
                        className="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-700 bg-slate-900 text-slate-400 disabled:opacity-30"
                        aria-label={tr('Move up', 'ऊपर करें')}
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(index, 1)}
                        disabled={index === items.length - 1 || isProcessing}
                        className="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-700 bg-slate-900 text-slate-400 disabled:opacity-30"
                        aria-label={tr('Move down', 'नीचे करें')}
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => rotateItem(item.id)}
                      disabled={isProcessing}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-400 transition hover:text-fuchsia-300"
                      aria-label={tr('Rotate', 'घुमाएँ')}
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                    </button>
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
            <div className="grid grid-cols-2 gap-3">
              <Field label={tr('Page size', 'पेज साइज़')}>
                <select value={pageSize} onChange={event => setPageSize(event.target.value as PageSize)} className={INPUT_CLASS}>
                  {PAGE_SIZE_OPTIONS.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
                </select>
              </Field>
              <Field label={tr('Orientation', 'ओरिएंटेशन')}>
                <select
                  value={orientation}
                  onChange={event => setOrientation(event.target.value as 'portrait' | 'landscape')}
                  disabled={pageSize === 'auto'}
                  className={INPUT_CLASS}
                >
                  <option value="portrait">{tr('Portrait', 'पोर्ट्रेट')}</option>
                  <option value="landscape">{tr('Landscape', 'लैंडस्केप')}</option>
                </select>
              </Field>
            </div>

            {pageSize === 'custom' && (
              <div className="grid grid-cols-3 gap-2">
                <Field label={tr('Width', 'चौड़ाई')}>
                  <input type="number" min={1} step="any" value={customWidth} onChange={event => setCustomWidth(event.target.value)} className={INPUT_CLASS} />
                </Field>
                <Field label={tr('Height', 'ऊंचाई')}>
                  <input type="number" min={1} step="any" value={customHeight} onChange={event => setCustomHeight(event.target.value)} className={INPUT_CLASS} />
                </Field>
                <Field label={tr('Unit', 'इकाई')}>
                  <select value={customUnit} onChange={event => setCustomUnit(event.target.value as Unit)} className={INPUT_CLASS}>
                    {UNIT_OPTIONS.map(option => <option key={option} value={option}>{UNIT_LABELS[option]}</option>)}
                  </select>
                </Field>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <CustomNumberSelect
                value={marginMm}
                onChange={next => setMarginMm(next)}
                options={MARGIN_OPTIONS.map(option => option.value)}
                language={language}
                label={tr('Margin', 'मार्जिन')}
                optionLabel={option => {
                  if (option === 0) return tr('No margin', 'कोई मार्जिन नहीं');
                  if (option === 6) return tr('Small · 6 mm', 'छोटा · 6 mm');
                  if (option === 12) return tr('Medium · 12 mm', 'मध्यम · 12 mm');
                  if (option === 20) return tr('Large · 20 mm', 'बड़ा · 20 mm');
                  return `${option} mm`;
                }}
                customMin={0}
                customMax={100}
                customStep={1}
                customUnit="mm"
                customLabel={tr('Custom margin (mm)', 'कस्टम मार्जिन (mm)')}
              />
              <Field label={tr('Image fit', 'इमेज फिट')}>
                <select value={fit} onChange={event => setFit(event.target.value as 'contain' | 'cover')} className={INPUT_CLASS}>
                  <option value="contain">{tr('Fit inside', 'अंदर फिट')}</option>
                  <option value="cover">{tr('Fill page', 'पेज भरें')}</option>
                </select>
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label={tr('Background', 'बैकग्राउंड')} hint={tr('For transparent PNG', 'पारदर्शी PNG के लिए')}>
                <input
                  type="color"
                  value={background}
                  onChange={event => setBackground(event.target.value)}
                  className="h-10 w-full cursor-pointer rounded-xl border border-slate-700 bg-slate-950 p-1"
                />
              </Field>
              <CustomNumberSelect
                value={quality}
                onChange={next => setQuality(next)}
                options={[0.95, 0.9, 0.75]}
                language={language}
                label={tr('Image quality', 'इमेज क्वालिटी')}
                optionLabel={option => {
                  if (Math.abs(option - 0.95) < 1e-9) return tr('High', 'हाई');
                  if (Math.abs(option - 0.9) < 1e-9) return tr('Good', 'अच्छी');
                  return tr('Smaller file', 'छोटी फाइल');
                }}
                customMin={1}
                customMax={100}
                customStep={1}
                customUnit="%"
                customLabel={tr('Custom quality (%)', 'कस्टम क्वालिटी (%)')}
                scale={100}
              />
            </div>

            {isProcessing && <ProgressBar value={progress} label={status} />}

            <button
              type="button"
              disabled={!items.length || isProcessing}
              onClick={() => void buildPdf()}
              className={`${PRIMARY_BUTTON} w-full`}
            >
              {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
              {isProcessing ? tr('Building PDF…', 'PDF बन रही है…') : tr('Create PDF', 'PDF बनाएँ')}
            </button>
          </Panel>

          {error && <ErrorNote>{error}</ErrorNote>}

          {result && (
            <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3">
              <SuccessNote>
                {tr(`${result.pageCount} page PDF is ready.`, `${result.pageCount} पेज की PDF तैयार है।`)}
              </SuccessNote>
              <p className="text-[11px] text-slate-300">
                {tr('PDF size', 'PDF साइज़')}: <span className="font-mono font-bold text-white">{formatBytes(result.size)}</span>
              </p>
              <button type="button" onClick={download} className={`${SUCCESS_BUTTON} w-full`}>
                <Download className="h-4 w-4" />
                {tr('Download PDF', 'PDF डाउनलोड करें')}
              </button>
            </div>
          )}
        </div>
      </div>
    </ToolShell>
  );
}
