import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  FileArchive,
  FileImage,
  Loader2,
  RefreshCw,
  Trash2
} from 'lucide-react';
import ToolShell from './shared/ToolShell';
import FileDropZone from './shared/FileDropZone';
import {
  IMAGE_FORMAT_META,
  canvasToBlob,
  downloadBlob,
  downloadZip,
  formatBytes
} from './shared/imageUtils';
import type { OutputFormat } from './shared/imageUtils';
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

const MAX_PAGES = 60;

type PdfInfo = { file: File; pageCount: number; size: number };
type Thumb = { page: number; url: string };
type PageResult = {
  page: number;
  blob: Blob;
  url: string;
  width: number;
  height: number;
  size: number;
  format: OutputFormat;
};

export default function PdfToImageTool({ language, onBack }: ToolProps) {
  const tr = (en: string, hi: string) => (language === 'HI' ? hi : en);
  const [info, setInfo] = useState<PdfInfo | null>(null);
  const [thumbs, setThumbs] = useState<Thumb[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [selection, setSelection] = useState('all');
  const [sizeMode, setSizeMode] = useState<'dpi' | 'width'>('dpi');
  const [dpi, setDpi] = useState(150);
  const [unit, setUnit] = useState<Unit>('px');
  const [widthValue, setWidthValue] = useState('1080');
  const [format, setFormat] = useState<OutputFormat>('jpeg');
  const [quality, setQuality] = useState(0.9);
  const [results, setResults] = useState<PageResult[]>([]);
  const thumbUrlsRef = useRef<Set<string>>(new Set());
  const resultUrlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const thumbUrls = thumbUrlsRef.current;
    const resultUrls = resultUrlsRef.current;
    return () => {
      thumbUrls.forEach(url => URL.revokeObjectURL(url));
      resultUrls.forEach(url => URL.revokeObjectURL(url));
    };
  }, []);

  const clearThumbs = () => {
    thumbUrlsRef.current.forEach(url => URL.revokeObjectURL(url));
    thumbUrlsRef.current.clear();
    setThumbs([]);
  };

  const clearResults = () => {
    resultUrlsRef.current.forEach(url => URL.revokeObjectURL(url));
    resultUrlsRef.current.clear();
    setResults([]);
  };

  const loadFile = async (file: File) => {
    setError('');
    clearResults();
    clearThumbs();
    if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') {
      setError(tr('Please choose a PDF file.', 'कृपया PDF फ़ाइल चुनें।'));
      return;
    }
    if (file.size > 100 * 1024 * 1024) {
      setError(tr('PDF is larger than 100 MB.', 'PDF 100 MB से बड़ी है।'));
      return;
    }
    setIsLoading(true);
    setStatus(tr('Reading PDF…', 'PDF पढ़ी जा रही है…'));
    try {
      const { loadPdf, renderPdfPageToCanvas, friendlyPdfError } = await import('./shared/pdfUtils');
      const pdf = await loadPdf(file);
      if (pdf.numPages > MAX_PAGES) {
        await pdf.destroy();
        throw new Error(`This PDF has ${pdf.numPages} pages. Maximum ${MAX_PAGES} pages are supported.`);
      }
      setInfo({ file, pageCount: pdf.numPages, size: file.size });
      setSelection('all');
      const nextThumbs: Thumb[] = [];
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
        setStatus(tr(`Loading page preview ${pageNumber} of ${pdf.numPages}…`, `पेज प्रीव्यू ${pageNumber} / ${pdf.numPages} लोड हो रहा है…`));
        const page = await pdf.getPage(pageNumber);
        const canvas = await renderPdfPageToCanvas(page, 0.22);
        const blob = await canvasToBlob(canvas, 'image/jpeg', 0.6);
        const url = URL.createObjectURL(blob);
        thumbUrlsRef.current.add(url);
        nextThumbs.push({ page: pageNumber, url });
        setThumbs([...nextThumbs]);
        page.cleanup();
      }
      await pdf.destroy();
      setStatus('');
    } catch (loadError) {
      const { friendlyPdfError } = await import('./shared/pdfUtils');
      setInfo(null);
      setError(friendlyPdfError(loadError));
      setStatus('');
    } finally {
      setIsLoading(false);
    }
  };

  const selectedPages = useMemo(() => {
    if (!info) return [] as number[];
    try {
      // Lazy require keeps the range parser out of non-PDF bundles.
      const pages: number[] = [];
      const trimmed = selection.trim();
      if (!trimmed || /^all$/i.test(trimmed)) {
        return Array.from({ length: info.pageCount }, (_, index) => index + 1);
      }
      for (const token of trimmed.split(',')) {
        const part = token.trim();
        if (!part) continue;
        const range = part.match(/^(\d+)\s*-\s*(\d+)$/);
        if (range) {
          let start = Number(range[1]);
          let end = Number(range[2]);
          if (start > end) [start, end] = [end, start];
          for (let page = start; page <= end; page += 1) {
            if (page >= 1 && page <= info.pageCount && !pages.includes(page)) pages.push(page);
          }
        } else if (/^\d+$/.test(part)) {
          const page = Number(part);
          if (page >= 1 && page <= info.pageCount && !pages.includes(page)) pages.push(page);
        }
      }
      return pages;
    } catch {
      return [];
    }
  }, [selection, info]);

  const targetWidthPx = () => {
    if (sizeMode === 'dpi') return 0;
    return Math.min(12000, Math.max(50, unitToPixels(Number(widthValue), unit, dpi)));
  };

  const convert = async () => {
    if (!info || isProcessing) return;
    if (!selectedPages.length) {
      setError(tr('Enter a valid page selection, e.g. 1-3, 5, 8-10.', 'सही पेज चुनें, जैसे 1-3, 5, 8-10।'));
      return;
    }
    if (selectedPages.length > MAX_PAGES) {
      setError(tr(`Please select ${MAX_PAGES} pages or fewer at a time.`, `एक बार में ${MAX_PAGES} पेज या कम चुनें।`));
      return;
    }
    clearResults();
    setIsProcessing(true);
    setError('');
    setProgress(0);
    try {
      const { loadPdf, renderPdfPageToCanvas } = await import('./shared/pdfUtils');
      const pdf = await loadPdf(info.file);
      const converted: PageResult[] = [];
      const widthPx = targetWidthPx();
      const meta = IMAGE_FORMAT_META[format];
      for (let index = 0; index < selectedPages.length; index += 1) {
        const pageNumber = selectedPages[index];
        setStatus(tr(`Converting page ${pageNumber}…`, `पेज ${pageNumber} कन्वर्ट हो रहा है…`));
        const page = await pdf.getPage(pageNumber);
        const baseViewport = page.getViewport({ scale: 1 });
        const scale = widthPx > 0 ? widthPx / baseViewport.width : dpi / 72;
        const canvas = await renderPdfPageToCanvas(page, scale);
        const blob = await canvasToBlob(canvas, meta.mime, format === 'png' ? undefined : quality);
        const url = URL.createObjectURL(blob);
        resultUrlsRef.current.add(url);
        converted.push({ page: pageNumber, blob, url, width: canvas.width, height: canvas.height, size: blob.size, format });
        setResults([...converted]);
        setProgress(Math.round(((index + 1) / selectedPages.length) * 100));
        page.cleanup();
      }
      await pdf.destroy();
      setStatus(tr('All selected pages are ready.', 'चुने गए सभी पेज तैयार हैं।'));
    } catch (convertError) {
      const { friendlyPdfError } = await import('./shared/pdfUtils');
      setError(friendlyPdfError(convertError));
      setStatus('');
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadOne = (item: PageResult) => {
    if (!info) return;
    const meta = IMAGE_FORMAT_META[item.format];
    downloadBlob(item.blob, `${info.file.name.replace(/\.pdf$/i, '')}-page-${String(item.page).padStart(3, '0')}.${meta.ext}`);
  };

  const downloadAll = async () => {
    if (!info || !results.length) return;
    if (results.length === 1) {
      downloadOne(results[0]);
      return;
    }
    await downloadZip(
      results.map(item => {
        const meta = IMAGE_FORMAT_META[item.format];
        return {
          name: `${info.file.name.replace(/\.pdf$/i, '')}-page-${String(item.page).padStart(3, '0')}.${meta.ext}`,
          blob: item.blob
        };
      }),
      'pdf-pages.zip'
    );
  };

  const reset = () => {
    clearThumbs();
    clearResults();
    setInfo(null);
    setError('');
    setStatus('');
    setProgress(0);
  };

  const selectedSet = new Set(selectedPages);

  return (
    <ToolShell
      title={tr('PDF to Image', 'PDF से इमेज')}
      subtitle={tr(
        'Pick pages, set DPI or exact width, and download JPG / PNG / WebP.',
        'पेज चुनें, DPI या सटीक चौड़ाई सेट करें और JPG / PNG / WebP डाउनलोड करें।'
      )}
      icon={<FileImage className="h-5 w-5" />}
      language={language}
      onBack={onBack}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          {!info ? (
            <FileDropZone
              accept="application/pdf,.pdf"
              onFiles={files => void loadFile(files[0])}
              disabled={isLoading}
              title={isLoading ? tr('Reading PDF and building previews…', 'PDF पढ़ी जा रही है और प्रीव्यू बन रहे हैं…') : tr('Drop a PDF here or click to choose', 'PDF यहाँ ड्रॉप करें या क्लिक करें')}
              hint={tr('Up to 60 pages · max 100 MB', '60 पेज तक · अधिकतम 100 MB')}
              icon={isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <FileImage className="h-5 w-5" />}
            />
          ) : (
            <Panel>
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-bold text-white" title={info.file.name}>{info.file.name}</p>
                  <p className="text-[10px] text-slate-400">{info.pageCount} pages · {formatBytes(info.size)}</p>
                </div>
                <button type="button" onClick={reset} disabled={isProcessing} className={SECONDARY_BUTTON}>
                  <RefreshCw className="h-3.5 w-3.5" />
                  {tr('Change', 'बदलें')}
                </button>
              </div>
              {status && <p className="text-[10px] font-semibold text-fuchsia-300">{status}</p>}
              <div className="grid max-h-72 grid-cols-4 gap-2 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/60 p-2">
                {thumbs.map(thumb => {
                  const selected = selectedSet.has(thumb.page);
                  return (
                    <button
                      key={thumb.page}
                      type="button"
                      onClick={() => {
                        const current = new Set(selectedSet);
                        if (current.has(thumb.page)) current.delete(thumb.page);
                        else current.add(thumb.page);
                        const sorted = Array.from(current).sort((a, b) => a - b);
                        setSelection(sorted.length ? sorted.join(',') : 'none');
                      }}
                      className={`relative overflow-hidden rounded-lg border-2 transition ${
                        selected ? 'border-fuchsia-400' : 'border-slate-800 opacity-70 hover:opacity-100'
                      }`}
                      title={`${tr('Page', 'पेज')} ${thumb.page}`}
                    >
                      <img src={thumb.url} alt={`Page ${thumb.page}`} className="h-20 w-full object-cover" />
                      <span className="absolute bottom-0 left-0 right-0 bg-slate-950/80 text-center text-[9px] font-bold text-white">
                        {thumb.page}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setSelection('all')} className={SECONDARY_BUTTON}>
                  {tr('All pages', 'सभी पेज')}
                </button>
                <button type="button" onClick={() => setSelection('none')} className={SECONDARY_BUTTON}>
                  {tr('Clear', 'साफ़ करें')}
                </button>
              </div>
              <Field label={tr('Page selection', 'पेज चयन')} hint={tr('Examples: all · 1-3, 5, 8-10', 'उदाहरण: all · 1-3, 5, 8-10')}>
                <input value={selection} onChange={event => setSelection(event.target.value)} className={INPUT_CLASS} />
              </Field>
            </Panel>
          )}
        </div>

        <div className="space-y-3">
          <Panel>
            <div className="grid grid-cols-2 gap-3">
              <Field label={tr('Size method', 'साइज़ तरीका')}>
                <select value={sizeMode} onChange={event => setSizeMode(event.target.value as 'dpi' | 'width')} className={INPUT_CLASS}>
                  <option value="dpi">{tr('Use DPI', 'DPI इस्तेमाल करें')}</option>
                  <option value="width">{tr('Exact width', 'सटीक चौड़ाई')}</option>
                </select>
              </Field>
              <CustomNumberSelect
                value={dpi}
                onChange={next => setDpi(next)}
                options={[72, 96, 150, 200, 300]}
                language={language}
                label={tr('DPI', 'DPI')}
                optionLabel={option => `${option} DPI`}
                customMin={24}
                customMax={1200}
                customStep={1}
                customUnit="DPI"
                customLabel={tr('Custom DPI', 'कस्टम DPI')}
              />
            </div>

            {sizeMode === 'width' && (
              <div className="grid grid-cols-2 gap-3">
                <Field label={tr('Width', 'चौड़ाई')}>
                  <input
                    type="number"
                    min={0.1}
                    step="any"
                    value={widthValue}
                    onChange={event => setWidthValue(event.target.value)}
                    className={INPUT_CLASS}
                  />
                </Field>
                <Field label={tr('Unit', 'इकाई')}>
                  <select value={unit} onChange={event => setUnit(event.target.value as Unit)} className={INPUT_CLASS}>
                    {UNIT_OPTIONS.map(option => <option key={option} value={option}>{UNIT_LABELS[option]}</option>)}
                  </select>
                </Field>
              </div>
            )}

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
                  min={0.3}
                  max={1}
                  step={0.02}
                  value={quality}
                  disabled={format === 'png'}
                  onChange={event => setQuality(Number(event.target.value))}
                  className="mt-3 w-full accent-fuchsia-500"
                />
              </Field>
            </div>
            <p className="text-[10px] text-slate-400">
              {tr('Selected pages', 'चुने गए पेज')}: <span className="font-bold text-white">{selectedPages.length}</span>
              {info && ` / ${info.pageCount}`}
            </p>

            {isProcessing && <ProgressBar value={progress} label={status} />}

            <button
              type="button"
              disabled={!info || isProcessing || !selectedPages.length}
              onClick={() => void convert()}
              className={`${PRIMARY_BUTTON} w-full`}
            >
              {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileImage className="h-4 w-4" />}
              {isProcessing ? tr('Converting…', 'कन्वर्ट हो रहा है…') : tr('Convert selected pages', 'चुने पेज कन्वर्ट करें')}
            </button>
          </Panel>

          {error && <ErrorNote>{error}</ErrorNote>}

          {results.length > 0 && (
            <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3">
              <SuccessNote>
                {tr(`${results.length} page image(s) ready.`, `${results.length} पेज इमेज तैयार हैं।`)}
              </SuccessNote>
              <div className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto">
                {results.map(item => (
                  <button
                    key={item.page}
                    type="button"
                    onClick={() => downloadOne(item)}
                    className="group relative overflow-hidden rounded-lg border border-slate-800 bg-slate-950"
                    title={tr('Download page', 'पेज डाउनलोड करें')}
                  >
                    <img src={item.url} alt={`Page ${item.page}`} className="h-24 w-full object-cover" />
                    <span className="absolute inset-x-0 bottom-0 bg-slate-950/85 px-1 py-0.5 text-center text-[9px] font-bold text-white">
                      {item.page} · {formatBytes(item.size)}
                    </span>
                    <span className="absolute inset-0 hidden items-center justify-center bg-slate-950/60 group-hover:flex">
                      <Download className="h-5 w-5 text-emerald-300" />
                    </span>
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => void downloadAll()} className={`${SUCCESS_BUTTON} w-full`}>
                {results.length > 1 ? <FileArchive className="h-4 w-4" /> : <Download className="h-4 w-4" />}
                {results.length > 1 ? tr('Download all (ZIP)', 'सभी डाउनलोड करें (ZIP)') : tr('Download image', 'इमेज डाउनलोड करें')}
              </button>
            </div>
          )}

          {info && results.length === 0 && !isProcessing && (
            <button type="button" onClick={reset} className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-400 transition hover:text-rose-300">
              <Trash2 className="h-3.5 w-3.5" />
              {tr('Remove this PDF', 'यह PDF हटाएँ')}
            </button>
          )}
        </div>
      </div>
    </ToolShell>
  );
}
