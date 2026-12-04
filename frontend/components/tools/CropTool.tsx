import { useEffect, useRef, useState } from 'react';
import {
  Crop,
  Download,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  RotateCw
} from 'lucide-react';
import ToolShell from './shared/ToolShell';
import FileDropZone from './shared/FileDropZone';
import {
  IMAGE_ACCEPT,
  IMAGE_FORMAT_META,
  baseNameOf,
  canvasToBlob,
  createCanvas,
  downloadBlob,
  formatBytes,
  loadImageFromBlob,
  validateImageFiles
} from './shared/imageUtils';
import type { OutputFormat } from './shared/imageUtils';
import type { ToolProps } from './shared/types';
import { UNIT_LABELS, UNIT_OPTIONS, pixelsToUnit, unitToPixels } from './shared/units';
import type { Unit } from './shared/units';
import CustomNumberSelect from './shared/CustomNumberSelect';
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

type CropBox = { x: number; y: number; w: number; h: number };
type DragMode = 'move' | 'nw' | 'ne' | 'sw' | 'se';
type SourceState = { file: File; url: string; width: number; height: number };

const CROP_PRESETS = [
  { id: 'free', label: 'Free crop', aspect: null as number | null, unit: null as Unit | null, width: 0, height: 0, dpi: 300 },
  { id: '1:1', label: 'Square 1 : 1', aspect: 1, unit: 'px' as Unit, width: 600, height: 600, dpi: 300 },
  { id: '3:4', label: 'Portrait 3 : 4', aspect: 3 / 4, unit: 'px' as Unit, width: 600, height: 800, dpi: 300 },
  { id: 'passport-cm', label: 'Passport 3.5 × 4.5 cm', aspect: 3.5 / 4.5, unit: 'cm' as Unit, width: 3.5, height: 4.5, dpi: 300 },
  { id: 'passport-mm', label: 'Passport 35 × 45 mm', aspect: 35 / 45, unit: 'mm' as Unit, width: 35, height: 45, dpi: 300 },
  { id: '2in', label: '2 × 2 inch', aspect: 1, unit: 'inch' as Unit, width: 2, height: 2, dpi: 300 }
];

const FULL_BOX: CropBox = { x: 0, y: 0, w: 1, h: 1 };

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export default function CropTool({ language, onBack }: ToolProps) {
  const tr = (en: string, hi: string) => (language === 'HI' ? hi : en);
  const [source, setSource] = useState<SourceState | null>(null);
  const [box, setBox] = useState<CropBox>(FULL_BOX);
  const [presetId, setPresetId] = useState('free');
  const [aspect, setAspect] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const [unit, setUnit] = useState<Unit>('px');
  const [dpi, setDpi] = useState(300);
  const [manualOutput, setManualOutput] = useState(false);
  const [outWidth, setOutWidth] = useState('');
  const [outHeight, setOutHeight] = useState('');
  const [format, setFormat] = useState<OutputFormat>('jpeg');
  const [quality, setQuality] = useState(0.92);
  const [result, setResult] = useState<{ blob: Blob; url: string; width: number; height: number; size: number; format: OutputFormat } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const sourceUrlRef = useRef('');
  const resultUrlRef = useRef('');
  const dragRef = useRef<{ mode: DragMode; startX: number; startY: number; box: CropBox } | null>(null);

  useEffect(() => {
    return () => {
      if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    };
  }, []);

  const revokeSource = () => {
    if (sourceUrlRef.current) {
      URL.revokeObjectURL(sourceUrlRef.current);
      sourceUrlRef.current = '';
    }
  };

  const revokeResult = () => {
    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = '';
    }
  };

  const loadFile = async (file: File) => {
    setError('');
    const { accepted, errors } = validateImageFiles([file]);
    if (!accepted.length) {
      setError(errors.join(' '));
      return;
    }
    try {
      const image = await loadImageFromBlob(file);
      revokeSource();
      revokeResult();
      const url = URL.createObjectURL(file);
      sourceUrlRef.current = url;
      setSource({ file, url, width: image.naturalWidth, height: image.naturalHeight });
      setBox(FULL_BOX);
      setPresetId('free');
      setAspect(null);
      setManualOutput(false);
      setResult(null);
      setOutWidth(String(image.naturalWidth));
      setOutHeight(String(image.naturalHeight));
      setUnit('px');
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'This image could not be read.');
    }
  };

  const cropAspect = source && box.h > 0 ? (box.w * source.width) / (box.h * source.height) : 1;

  useEffect(() => {
    if (!source || manualOutput) return;
    const pxWidth = Math.max(1, Math.round(box.w * source.width));
    const pxHeight = Math.max(1, Math.round(box.h * source.height));
    setOutWidth(String(pixelsToUnit(pxWidth, unit, dpi)));
    setOutHeight(String(pixelsToUnit(pxHeight, unit, dpi)));
  }, [box, unit, dpi, manualOutput, source]);

  const applyPreset = (nextId: string) => {
    const preset = CROP_PRESETS.find(entry => entry.id === nextId);
    if (!preset || !source) return;
    setPresetId(nextId);
    setAspect(preset.aspect);
    setResult(null);
    if (!preset.aspect) {
      setBox(FULL_BOX);
      setManualOutput(false);
      return;
    }
    const hPerW = source.width / (preset.aspect * source.height);
    let width = 1;
    let height = hPerW;
    if (height > 1) {
      height = 1;
      width = 1 / hPerW;
    }
    setBox({ x: (1 - width) / 2, y: (1 - height) / 2, w: width, h: height });
    setManualOutput(false);
    setUnit(preset.unit || 'px');
    setDpi(preset.dpi);
  };

  const beginDrag = (event: React.PointerEvent, mode: DragMode) => {
    if (!imageRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    dragRef.current = { mode, startX: event.clientX, startY: event.clientY, box };
    setDragging(true);
  };

  const onPointerMove = (event: React.PointerEvent) => {
    const drag = dragRef.current;
    const image = imageRef.current;
    if (!drag || !image) return;
    const rect = image.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dx = (event.clientX - drag.startX) / rect.width;
    const dy = (event.clientY - drag.startY) / rect.height;
    const minSize = 0.04;
    let { x, y, w, h } = drag.box;

    if (drag.mode === 'move') {
      x = clamp(x + dx, 0, 1 - w);
      y = clamp(y + dy, 0, 1 - h);
      setBox({ x, y, w, h });
      return;
    }

    const left = x;
    const top = y;
    const right = x + w;
    const bottom = y + h;

    if (aspect) {
      const hPerW = source ? source.width / (aspect * source.height) : 1;
      let nextWidth = w;
      if (drag.mode === 'nw' || drag.mode === 'sw') nextWidth = w - dx;
      else nextWidth = w + dx;
      const maxWidthByHeight = drag.mode === 'nw' || drag.mode === 'ne'
        ? bottom / hPerW
        : (1 - top) / hPerW;
      const maxWidthBySide = drag.mode === 'nw' || drag.mode === 'sw' ? right : 1 - left;
      nextWidth = clamp(nextWidth, minSize, Math.min(maxWidthByHeight, maxWidthBySide));
      const nextHeight = nextWidth * hPerW;
      const nextX = drag.mode === 'nw' || drag.mode === 'sw' ? right - nextWidth : left;
      const nextY = drag.mode === 'nw' || drag.mode === 'ne' ? bottom - nextHeight : top;
      setBox({ x: nextX, y: nextY, w: nextWidth, h: nextHeight });
      return;
    }

    if (drag.mode.includes('w')) {
      const nextLeft = clamp(left + dx, 0, right - minSize);
      x = nextLeft;
      w = right - nextLeft;
    }
    if (drag.mode.includes('e')) {
      const nextRight = clamp(right + dx, left + minSize, 1);
      w = nextRight - left;
    }
    if (drag.mode.includes('n')) {
      const nextTop = clamp(top + dy, 0, bottom - minSize);
      y = nextTop;
      h = bottom - nextTop;
    }
    if (drag.mode.includes('s')) {
      const nextBottom = clamp(bottom + dy, top + minSize, 1);
      h = nextBottom - top;
    }
    setBox({ x, y, w, h });
  };

  const endDrag = () => {
    dragRef.current = null;
    setDragging(false);
  };

  const rotate = async () => {
    if (!source) return;
    try {
      const image = await loadImageFromBlob(source.file);
      const canvas = createCanvas(source.height, source.width);
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas is not available.');
      context.translate(canvas.width / 2, canvas.height / 2);
      context.rotate(Math.PI / 2);
      context.drawImage(image, -source.width / 2, -source.height / 2);
      const blob = await canvasToBlob(canvas, 'image/png');
      const rotatedFile = new File([blob], source.file.name, { type: 'image/png' });
      revokeSource();
      revokeResult();
      const url = URL.createObjectURL(rotatedFile);
      sourceUrlRef.current = url;
      setSource({ file: rotatedFile, url, width: canvas.width, height: canvas.height });
      setBox(FULL_BOX);
      setPresetId('free');
      setAspect(null);
      setManualOutput(false);
      setResult(null);
    } catch (rotateError) {
      setError(rotateError instanceof Error ? rotateError.message : 'Could not rotate this image.');
    }
  };

  const onOutputWidth = (value: string) => {
    setOutWidth(value);
    if (!aspect || !Number.isFinite(Number(value))) return;
    const next = Number(value);
    if (next > 0) setOutHeight(String(Number((next / cropAspect).toFixed(unit === 'px' ? 0 : 2))));
  };

  const onOutputHeight = (value: string) => {
    setOutHeight(value);
    if (!aspect || !Number.isFinite(Number(value))) return;
    const next = Number(value);
    if (next > 0) setOutWidth(String(Number((next * cropAspect).toFixed(unit === 'px' ? 0 : 2))));
  };

  const processCrop = async () => {
    if (!source || isProcessing) return;
    let outWidthPx = manualOutput ? unitToPixels(Number(outWidth), unit, dpi) : Math.max(1, Math.round(box.w * source.width));
    let outHeightPx = manualOutput ? unitToPixels(Number(outHeight), unit, dpi) : Math.max(1, Math.round(box.h * source.height));
    outWidthPx = clamp(Math.round(outWidthPx), 1, 12000);
    outHeightPx = clamp(Math.round(outHeightPx), 1, 12000);
    if (!Number.isFinite(outWidthPx) || !Number.isFinite(outHeightPx)) {
      setError(tr('Enter a valid output size.', 'सही आउटपुट साइज़ दर्ज करें।'));
      return;
    }

    setIsProcessing(true);
    setError('');
    try {
      const image = await loadImageFromBlob(source.file);
      const canvas = createCanvas(outWidthPx, outHeightPx);
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas is not available.');
      if (format === 'jpeg') {
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
      }
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      const sx = box.x * image.naturalWidth;
      const sy = box.y * image.naturalHeight;
      const sw = box.w * image.naturalWidth;
      const sh = box.h * image.naturalHeight;
      context.drawImage(image, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
      const meta = IMAGE_FORMAT_META[format];
      const blob = await canvasToBlob(canvas, meta.mime, format === 'png' ? undefined : quality);
      revokeResult();
      const url = URL.createObjectURL(blob);
      resultUrlRef.current = url;
      setResult({ blob, url, width: canvas.width, height: canvas.height, size: blob.size, format });
    } catch (cropError) {
      setError(cropError instanceof Error ? cropError.message : 'Could not crop this image.');
    } finally {
      setIsProcessing(false);
    }
  };

  const download = () => {
    if (!source || !result) return;
    const meta = IMAGE_FORMAT_META[result.format];
    downloadBlob(result.blob, `${baseNameOf(source.file.name)}-crop-${result.width}x${result.height}.${meta.ext}`);
  };

  const resetAll = () => {
    revokeSource();
    revokeResult();
    setSource(null);
    setResult(null);
    setBox(FULL_BOX);
    setPresetId('free');
    setAspect(null);
    setManualOutput(false);
    setError('');
    if (inputRef.current) inputRef.current.value = '';
  };

  const outputPreview = manualOutput
    ? `${unitToPixels(Number(outWidth), unit, dpi) || 0} × ${unitToPixels(Number(outHeight), unit, dpi) || 0} px`
    : `${Math.max(1, Math.round(box.w * (source?.width || 0)))} × ${Math.max(1, Math.round(box.h * (source?.height || 0)))} px`;

  return (
    <ToolShell
      title={tr('Crop Image', 'इमेज क्रॉप')}
      subtitle={tr(
        'Drag the crop box, choose px / cm / inch / mm and download the exact size.',
        'क्रॉप बॉक्स खींचें, px / cm / inch / mm चुनें और सटीक साइज़ डाउनलोड करें।'
      )}
      icon={<Crop className="h-5 w-5" />}
      language={language}
      onBack={onBack}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          {!source ? (
            <FileDropZone
              accept={IMAGE_ACCEPT}
              onFiles={files => void loadFile(files[0])}
              title={tr('Drop an image here or click to choose', 'इमेज यहाँ ड्रॉप करें या क्लिक करें')}
              hint={tr('JPG, PNG or WebP · one image at a time', 'JPG, PNG या WebP · एक समय पर एक इमेज')}
            />
          ) : (
            <Panel>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-bold text-white" title={source.file.name}>{source.file.name}</p>
                  <p className="text-[10px] text-slate-400">{source.width} × {source.height} px · {formatBytes(source.file.size)}</p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => void rotate()} className={SECONDARY_BUTTON}>
                    <RotateCw className="h-3.5 w-3.5" />
                    {tr('Rotate', 'घुमाएँ')}
                  </button>
                  <button type="button" onClick={resetAll} className={SECONDARY_BUTTON}>
                    <RefreshCw className="h-3.5 w-3.5" />
                    {tr('Change', 'बदलें')}
                  </button>
                </div>
              </div>

              <div
                className="relative mx-auto w-fit max-w-full touch-none select-none overflow-hidden rounded-xl border border-slate-800 bg-slate-950"
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
              >
                <img
                  ref={imageRef}
                  src={source.url}
                  alt={tr('Crop preview', 'क्रॉप प्रीव्यू')}
                  draggable={false}
                  className="block max-h-[420px] max-w-full"
                />
                <div
                  className="absolute cursor-move border-2 border-fuchsia-400"
                  style={{
                    left: `${box.x * 100}%`,
                    top: `${box.y * 100}%`,
                    width: `${box.w * 100}%`,
                    height: `${box.h * 100}%`,
                    boxShadow: '0 0 0 9999px rgba(2, 6, 23, 0.66)'
                  }}
                  onPointerDown={event => beginDrag(event, 'move')}
                >
                  {(['nw', 'ne', 'sw', 'se'] as DragMode[]).map(handle => (
                    <span
                      key={handle}
                      role="presentation"
                      onPointerDown={event => beginDrag(event, handle)}
                      className={`absolute h-4 w-4 rounded-sm border-2 border-slate-950 bg-fuchsia-300 ${
                        handle === 'nw' ? '-left-2 -top-2 cursor-nwse-resize'
                          : handle === 'ne' ? '-right-2 -top-2 cursor-nesw-resize'
                            : handle === 'sw' ? '-bottom-2 -left-2 cursor-nesw-resize'
                              : '-bottom-2 -right-2 cursor-nwse-resize'
                      }`}
                    />
                  ))}
                  <span className="pointer-events-none absolute left-1 top-1 rounded bg-slate-950/80 px-1.5 py-0.5 text-[9px] font-mono text-fuchsia-200">
                    {Math.round(box.w * source.width)} × {Math.round(box.h * source.height)}
                  </span>
                </div>
              </div>
              <p className="text-center text-[10px] text-slate-500">
                {dragging ? tr('Release to finish the crop area.', 'क्रॉप एरिया सेट करने के लिए छोड़ें।') : tr('Drag inside to move, corners to resize.', 'अंदर से खींचकर मूव करें, कोनों से साइज़ बदलें।')}
              </p>
            </Panel>
          )}
        </div>

        <div className="space-y-3">
          <Panel>
            <Field label={tr('Crop preset', 'क्रॉप प्रीसेट')}>
              <select value={presetId} onChange={event => applyPreset(event.target.value)} disabled={!source} className={INPUT_CLASS}>
                {CROP_PRESETS.map(entry => <option key={entry.id} value={entry.id}>{entry.label}</option>)}
              </select>
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label={tr('Unit', 'इकाई')}>
                <select value={unit} onChange={event => setUnit(event.target.value as Unit)} className={INPUT_CLASS}>
                  {UNIT_OPTIONS.map(option => <option key={option} value={option}>{UNIT_LABELS[option]}</option>)}
                </select>
              </Field>
              <CustomNumberSelect
                value={dpi}
                onChange={next => setDpi(next)}
                options={[72, 150, 200, 300, 600]}
                language={language}
                label={tr('DPI', 'DPI')}
                hint={tr('Used for cm / inch / mm', 'cm / inch / mm के लिए')}
                optionLabel={option => `${option} DPI`}
                customMin={24}
                customMax={1200}
                customStep={1}
                customUnit="DPI"
                customLabel={tr('Custom DPI', 'कस्टम DPI')}
              />
            </div>

            <label className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-[11px] font-bold text-slate-300">
              <input
                type="checkbox"
                checked={manualOutput}
                onChange={event => setManualOutput(event.target.checked)}
                className="h-4 w-4 accent-fuchsia-500"
              />
              {tr('Set manual output size', 'मैन्युअल आउटपुट साइज़ सेट करें')}
            </label>

            <div className="grid grid-cols-2 gap-3">
              <Field label={`${tr('Width', 'चौड़ाई')} (${UNIT_LABELS[unit]})`}>
                <input
                  type="number"
                  min={0.1}
                  step="any"
                  value={outWidth}
                  disabled={!manualOutput}
                  onChange={event => onOutputWidth(event.target.value)}
                  className={INPUT_CLASS}
                />
              </Field>
              <Field label={`${tr('Height', 'ऊंचाई')} (${UNIT_LABELS[unit]})`}>
                <input
                  type="number"
                  min={0.1}
                  step="any"
                  value={outHeight}
                  disabled={!manualOutput}
                  onChange={event => onOutputHeight(event.target.value)}
                  className={INPUT_CLASS}
                />
              </Field>
            </div>
            <p className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-[11px] font-semibold text-slate-300">
              {tr('Output', 'आउटपुट')}: <span className="font-mono text-fuchsia-300">{outputPreview}</span>
              {manualOutput && aspect && (
                <span className="ml-2 text-slate-500">{tr('Aspect locked to crop', 'अनुपात क्रॉप से लॉक')}</span>
              )}
            </p>

            <div className="grid grid-cols-2 gap-3">
              <Field label={tr('Format', 'फॉर्मेट')}>
                <select value={format} onChange={event => setFormat(event.target.value as OutputFormat)} className={INPUT_CLASS}>
                  <option value="jpeg">JPG</option>
                  <option value="png">PNG</option>
                  <option value="webp">WebP</option>
                </select>
              </Field>
              <Field label={tr('Quality', 'क्वालिटी')}>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.02}
                  value={quality}
                  disabled={format === 'png'}
                  onChange={event => setQuality(Number(event.target.value))}
                  className="mt-3 w-full accent-fuchsia-500"
                />
              </Field>
            </div>

            <button
              type="button"
              disabled={!source || isProcessing}
              onClick={() => void processCrop()}
              className={`${PRIMARY_BUTTON} w-full`}
            >
              {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crop className="h-4 w-4" />}
              {isProcessing ? tr('Cropping…', 'क्रॉप हो रहा है…') : tr('Crop image', 'इमेज क्रॉप करें')}
            </button>
          </Panel>

          {error && <ErrorNote>{error}</ErrorNote>}

          {result && source && (
            <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3">
              <SuccessNote>
                {tr('Cropped image is ready.', 'क्रॉप की गई इमेज तैयार है।')}
              </SuccessNote>
              <div className="flex min-h-32 items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-slate-950">
                <img src={result.url} alt={tr('Cropped preview', 'क्रॉप प्रीव्यू')} className="max-h-56 max-w-full object-contain" />
              </div>
              <p className="text-[11px] text-slate-300">
                {result.width} × {result.height} px · {formatBytes(result.size)}
              </p>
              <button type="button" onClick={download} className={`${SUCCESS_BUTTON} w-full`}>
                <Download className="h-4 w-4" />
                {tr('Download cropped image', 'क्रॉप की गई इमेज डाउनलोड करें')}
              </button>
            </div>
          )}

          {!source && (
            <p className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/50 px-3 py-2 text-[11px] text-slate-400">
              <ImageIcon className="h-4 w-4 shrink-0" />
              {tr('Select an image to start cropping.', 'क्रॉप शुरू करने के लिए इमेज चुनें।')}
            </p>
          )}
        </div>
      </div>
    </ToolShell>
  );
}
