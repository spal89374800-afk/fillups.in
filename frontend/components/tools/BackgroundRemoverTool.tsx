import { useEffect, useRef, useState } from 'react';
import {
  Download,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Sparkles,
  Wand2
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
  validateImageFiles
} from './shared/imageUtils';
import type { ToolProps } from './shared/types';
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

type SourceState = { file: File; url: string; width: number; height: number };
type BackgroundChoice = 'transparent' | 'white' | 'blue' | 'red' | 'custom';
type ResultState = { blob: Blob; url: string; width: number; height: number; size: number; format: 'png' | 'jpeg' };

const MODEL_ID = 'Xenova/modnet';

export default function BackgroundRemoverTool({ language, onBack }: ToolProps) {
  const tr = (en: string, hi: string) => (language === 'HI' ? hi : en);
  const [source, setSource] = useState<SourceState | null>(null);
  const [result, setResult] = useState<ResultState | null>(null);
  const [background, setBackground] = useState<BackgroundChoice>('transparent');
  const [customColor, setCustomColor] = useState('#e2e8f0');
  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const pipelineRef = useRef<unknown>(null);
  const sourceUrlRef = useRef('');
  const resultUrlRef = useRef('');
  const [modelReady, setModelReady] = useState(false);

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
      setResult(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'This image could not be read.');
    }
  };

  const getPipeline = async () => {
    if (pipelineRef.current) return pipelineRef.current;
    setStatus(tr('Loading AI model (first time only)…', 'AI मॉडल लोड हो रहा है (सिर्फ पहली बार)…'));
    const transformers = await import('@huggingface/transformers');
    const segmenter = await transformers.pipeline('background-removal', MODEL_ID, {
      dtype: 'fp32',
      device: 'wasm',
      progress_callback: (event: { status?: string; progress?: number; file?: string }) => {
        if (event?.status === 'progress' && typeof event.progress === 'number') {
          setProgress(Math.max(0, Math.min(100, event.progress)));
          if (event.file) {
            setStatus(tr(`Downloading AI model · ${event.file}`, `AI मॉडल डाउनलोड हो रहा है · ${event.file}`));
          }
        }
      }
    });
    pipelineRef.current = segmenter;
    setModelReady(true);
    setProgress(100);
    setStatus(tr('AI model ready.', 'AI मॉडल तैयार है।'));
    return segmenter;
  };

  const processImage = async () => {
    if (!source || isProcessing) return;
    setIsProcessing(true);
    setError('');
    setProgress(0);
    try {
      const segmenter = await getPipeline();
      setStatus(tr('Removing background…', 'बैकग्राउंड हट रहा है…'));
      const transformers = await import('@huggingface/transformers');
      const input = await transformers.RawImage.fromBlob(source.file);
      const output = await (segmenter as (image: unknown) => Promise<unknown>)(input);
      const mask = Array.isArray(output) ? output[0] : output;
      if (!mask || typeof (mask as { toCanvas?: unknown }).toCanvas !== 'function') {
        throw new Error('The AI model did not return a valid mask.');
      }
      const maskCanvas = (mask as { toCanvas: () => HTMLCanvasElement }).toCanvas();
      const canvas = createCanvas(source.width, source.height);
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas is not available.');
      const color = background === 'transparent'
        ? null
        : background === 'white'
          ? '#ffffff'
          : background === 'blue'
            ? '#bfdbfe'
            : background === 'red'
              ? '#fecaca'
              : customColor;
      if (format === 'jpeg' && !color) {
        context.fillStyle = '#ffffff';
      } else if (color) {
        context.fillStyle = color;
      }
      if (format === 'jpeg' || color) {
        context.fillRect(0, 0, canvas.width, canvas.height);
      }
      context.drawImage(maskCanvas, 0, 0, canvas.width, canvas.height);
      const blob = await canvasToBlob(canvas, format === 'png' ? 'image/png' : 'image/jpeg', format === 'png' ? undefined : 0.92);
      revokeResult();
      const url = URL.createObjectURL(blob);
      resultUrlRef.current = url;
      setResult({ blob, url, width: canvas.width, height: canvas.height, size: blob.size, format });
      setStatus(tr('Background removed.', 'बैकग्राउंड हट गया।'));
    } catch (processError) {
      setError(processError instanceof Error ? processError.message : tr('Could not remove the background.', 'बैकग्राउंड नहीं हट सका।'));
      setStatus('');
    } finally {
      setIsProcessing(false);
    }
  };

  const download = () => {
    if (!source || !result) return;
    downloadBlob(
      result.blob,
      `${baseNameOf(source.file.name)}-no-background.${result.format === 'png' ? 'png' : 'jpg'}`
    );
  };

  const resetAll = () => {
    revokeSource();
    revokeResult();
    setSource(null);
    setResult(null);
    setError('');
    setStatus('');
    setProgress(0);
  };

  return (
    <ToolShell
      title={tr('Background Remover', 'बैकग्राउंड रिमूवर')}
      subtitle={tr(
        'AI portrait cut-out with transparent or coloured background — on your device.',
        'AI से पोर्ट्रेट कटआउट — पारदर्शी या रंगीन बैकग्राउंड, आपके डिवाइस पर।'
      )}
      icon={<Wand2 className="h-5 w-5" />}
      language={language}
      onBack={onBack}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          {!source ? (
            <FileDropZone
              accept={IMAGE_ACCEPT}
              onFiles={files => void loadFile(files[0])}
              title={tr('Drop a portrait photo here or click to choose', 'पोर्ट्रेट फोटो यहाँ ड्रॉप करें या क्लिक करें')}
              hint={tr('JPG, PNG or WebP · one photo at a time', 'JPG, PNG या WebP · एक समय पर एक फोटो')}
              icon={<Sparkles className="h-5 w-5" />}
            />
          ) : (
            <Panel>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-bold text-white" title={source.file.name}>{source.file.name}</p>
                  <p className="text-[10px] text-slate-400">{source.width} × {source.height} px · {formatBytes(source.file.size)}</p>
                </div>
                <button type="button" onClick={resetAll} className={SECONDARY_BUTTON}>
                  <RefreshCw className="h-3.5 w-3.5" />
                  {tr('Change', 'बदलें')}
                </button>
              </div>
              <div className="flex min-h-40 items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-[repeating-conic-gradient(#0f172a_0%_25%,#111827_0%_50%)] bg-[length:18px_18px]">
                <img src={result?.url || source.url} alt={tr('Preview', 'प्रीव्यू')} className="max-h-64 max-w-full object-contain" />
              </div>
              {result && (
                <p className="text-[10px] font-semibold text-emerald-300">
                  {tr('After', 'बाद')}: {result.width} × {result.height} px · {formatBytes(result.size)}
                </p>
              )}
            </Panel>
          )}
        </div>

        <div className="space-y-3">
          <Panel>
            <div className="grid grid-cols-2 gap-3">
              <Field label={tr('Background', 'बैकग्राउंड')}>
                <select
                  value={background}
                  onChange={event => setBackground(event.target.value as BackgroundChoice)}
                  className={INPUT_CLASS}
                >
                  <option value="transparent">{tr('Transparent', 'पारदर्शी')}</option>
                  <option value="white">{tr('White', 'सफ़ेद')}</option>
                  <option value="blue">{tr('Light blue', 'हल्का नीला')}</option>
                  <option value="red">{tr('Light red', 'हल्का लाल')}</option>
                  <option value="custom">{tr('Custom colour', 'कस्टम रंग')}</option>
                </select>
              </Field>
              <Field label={tr('Output format', 'आउटपुट फॉर्मेट')}>
                <select
                  value={format}
                  onChange={event => {
                    const next = event.target.value as 'png' | 'jpeg';
                    setFormat(next);
                    if (next === 'jpeg' && background === 'transparent') setBackground('white');
                  }}
                  className={INPUT_CLASS}
                >
                  <option value="png">PNG</option>
                  <option value="jpeg">JPG</option>
                </select>
              </Field>
            </div>

            {background === 'custom' && (
              <Field label={tr('Custom background colour', 'कस्टम बैकग्राउंड रंग')}>
                <input
                  type="color"
                  value={customColor}
                  onChange={event => setCustomColor(event.target.value)}
                  className="h-10 w-full cursor-pointer rounded-xl border border-slate-700 bg-slate-950 p-1"
                />
              </Field>
            )}

            {isProcessing && (
              <ProgressBar
                value={progress}
                label={status || tr('Preparing…', 'तैयार हो रहा है…')}
              />
            )}

            <button
              type="button"
              disabled={!source || isProcessing}
              onClick={() => void processImage()}
              className={`${PRIMARY_BUTTON} w-full`}
            >
              {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {isProcessing
                ? tr('Removing background…', 'बैकग्राउंड हट रहा है…')
                : tr('Remove background', 'बैकग्राउंड हटाएँ')}
            </button>
          </Panel>

          {error && <ErrorNote>{error}</ErrorNote>}

          {!modelReady && (
            <p className="rounded-xl border border-sky-500/25 bg-sky-500/10 px-3 py-2 text-[11px] font-semibold leading-relaxed text-sky-200">
              {tr(
                'First use downloads a ~25 MB AI model once. Your photo is never uploaded — only the model file is downloaded.',
                'पहली बार ~25 MB का AI मॉडल एक बार डाउनलोड होता है। आपकी फोटो कहीं अपलोड नहीं होती — सिर्फ मॉडल फाइल डाउनलोड होती है।'
              )}
            </p>
          )}

          {result && (
            <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3">
              <SuccessNote>{tr('Background removed successfully.', 'बैकग्राउंड सफलतापूर्वक हट गया।')}</SuccessNote>
              <button type="button" onClick={download} className={`${SUCCESS_BUTTON} w-full`}>
                <Download className="h-4 w-4" />
                {tr('Download image', 'इमेज डाउनलोड करें')}
              </button>
            </div>
          )}

          <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[10px] font-semibold leading-relaxed text-amber-200">
            {tr(
              'Honest limit: this AI works best on portrait photos with a clear background. Hair edges and busy backgrounds may not be perfect.',
              'सच्ची सीमा: यह AI साफ़ बैकग्राउंड वाली पोर्ट्रेट फोटो में सबसे अच्छा काम करता है। बालों के किनारे और भीड़भाड़ वाले बैकग्राउंड 100% परफेक्ट नहीं हो सकते।'
            )}
          </p>

          {!source && (
            <p className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/50 px-3 py-2 text-[11px] text-slate-400">
              <ImageIcon className="h-4 w-4 shrink-0" />
              {tr('Select a photo to start.', 'शुरू करने के लिए फोटो चुनें।')}
            </p>
          )}
        </div>
      </div>
    </ToolShell>
  );
}
