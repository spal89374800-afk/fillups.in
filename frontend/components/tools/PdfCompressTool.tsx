import { useEffect, useState } from 'react';
import {
  Download,
  FileText,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Trash2
} from 'lucide-react';
import ToolShell from './shared/ToolShell';
import FileDropZone from './shared/FileDropZone';
import {
  downloadBlob,
  formatBytes
} from './shared/imageUtils';
import type { ToolProps } from './shared/types';
import {
  ErrorNote,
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
type ResultState = { blob: Blob; size: number; pageCount: number; dpi: number };

export default function PdfCompressTool({ language, onBack }: ToolProps) {
  const tr = (en: string, hi: string) => (language === 'HI' ? hi : en);
  const [info, setInfo] = useState<PdfInfo | null>(null);
  const [dpi, setDpi] = useState(120);
  const [quality, setQuality] = useState(0.62);
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState<ResultState | null>(null);

  useEffect(() => () => {
    // Result blobs are downloaded directly, no object URLs are kept here.
  }, []);

  const loadFile = async (file: File) => {
    setError('');
    setResult(null);
    if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') {
      setError(tr('Please choose a PDF file.', 'कृपया PDF फ़ाइल चुनें।'));
      return;
    }
    if (file.size > 100 * 1024 * 1024) {
      setError(tr('PDF is larger than 100 MB.', 'PDF 100 MB से बड़ी है।'));
      return;
    }
    setIsLoading(true);
    try {
      const { loadPdf, friendlyPdfError } = await import('./shared/pdfUtils');
      const pdf = await loadPdf(file);
      if (pdf.numPages > MAX_PAGES) {
        await pdf.destroy();
        throw new Error(`This PDF has ${pdf.numPages} pages. Maximum ${MAX_PAGES} pages are supported.`);
      }
      setInfo({ file, pageCount: pdf.numPages, size: file.size });
      await pdf.destroy();
    } catch (loadError) {
      const { friendlyPdfError } = await import('./shared/pdfUtils');
      setError(friendlyPdfError(loadError));
    } finally {
      setIsLoading(false);
    }
  };

  const compress = async () => {
    if (!info || isProcessing) return;
    setIsProcessing(true);
    setError('');
    setResult(null);
    setProgress(0);
    setStatus(tr('Opening PDF…', 'PDF खुल रही है…'));
    try {
      const { loadPdf, renderPdfPageToCanvas, getPdfPageSize } = await import('./shared/pdfUtils');
      const { canvasToBlob } = await import('./shared/imageUtils');
      const { PDFDocument } = await import('pdf-lib');
      const pdf = await loadPdf(info.file);
      const output = await PDFDocument.create();
      for (let index = 1; index <= pdf.numPages; index += 1) {
        setStatus(tr(`Compressing page ${index} of ${pdf.numPages}…`, `पेज ${index} / ${pdf.numPages} कंप्रेस हो रहा है…`));
        const page = await pdf.getPage(index);
        const pageSize = getPdfPageSize(page);
        const canvas = await renderPdfPageToCanvas(page, dpi / 72);
        const jpeg = await canvasToBlob(canvas, 'image/jpeg', quality);
        const bytes = new Uint8Array(await jpeg.arrayBuffer());
        const embedded = await output.embedJpg(bytes);
        const outputPage = output.addPage([pageSize.width, pageSize.height]);
        outputPage.drawImage(embedded, {
          x: 0,
          y: 0,
          width: pageSize.width,
          height: pageSize.height
        });
        setProgress(Math.round((index / pdf.numPages) * 100));
        page.cleanup();
      }
      setStatus(tr('Saving compressed PDF…', 'कंप्रेस PDF सेव हो रही है…'));
      const saved = await output.save();
      const blob = new Blob([new Uint8Array(saved)], { type: 'application/pdf' });
      setResult({ blob, size: blob.size, pageCount: pdf.numPages, dpi });
      await pdf.destroy();
      setStatus(tr('Compressed PDF ready.', 'कंप्रेस PDF तैयार है।'));
    } catch (compressError) {
      const { friendlyPdfError } = await import('./shared/pdfUtils');
      setError(friendlyPdfError(compressError));
      setStatus('');
    } finally {
      setIsProcessing(false);
    }
  };

  const download = () => {
    if (!info || !result) return;
    downloadBlob(result.blob, `${info.file.name.replace(/\.pdf$/i, '')}-compressed.pdf`);
  };

  const reset = () => {
    setInfo(null);
    setResult(null);
    setError('');
    setStatus('');
    setProgress(0);
  };

  const originalSize = info?.size || 0;
  const savedPercent = result && originalSize > 0
    ? Math.round((1 - result.size / originalSize) * 100)
    : 0;
  const smaller = !!result && result.size < originalSize;

  return (
    <ToolShell
      title={tr('PDF Compress', 'PDF कंप्रेस')}
      subtitle={tr(
        'Shrink scanned PDFs by rendering pages as high-quality images.',
        'स्कैन PDF के पेज को हाई-क्वालिटी इमेज में बदलकर साइज़ कम करें।'
      )}
      icon={<FileText className="h-5 w-5" />}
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
              title={isLoading ? tr('Reading PDF…', 'PDF पढ़ी जा रही है…') : tr('Drop a PDF here or click to choose', 'PDF यहाँ ड्रॉप करें या क्लिक करें')}
              hint={tr('Text or scanned PDF · up to 60 pages · max 100 MB', 'टेक्स्ट या स्कैन PDF · 60 पेज तक · अधिकतम 100 MB')}
              icon={isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <FileText className="h-5 w-5" />}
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
            </Panel>
          )}

          <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] font-semibold leading-relaxed text-amber-200">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {tr(
                'Important: compressed pages become images, so text will no longer be selectable or searchable. Password-protected PDFs are rejected — passwords are never cracked or stored.',
                'ज़रूरी: कंप्रेस पेज इमेज बन जाते हैं, इसलिए टेक्स्ट सेलेक्ट या सर्च नहीं होगा। पासवर्ड वाली PDF अस्वीकार होंगी — पासवर्ड कभी तोड़ा या सेव नहीं किया जाता।'
              )}
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <Panel>
            <div className="grid grid-cols-2 gap-3">
              <CustomNumberSelect
                value={quality}
                onChange={next => setQuality(next)}
                options={[0.82, 0.62, 0.45, 0.3]}
                language={language}
                label={tr('Image quality', 'इमेज क्वालिटी')}
                optionLabel={option => {
                  if (Math.abs(option - 0.82) < 1e-9) return tr('Light compression', 'हल्का कंप्रेस');
                  if (Math.abs(option - 0.62) < 1e-9) return tr('Balanced', 'संतुलित');
                  if (Math.abs(option - 0.45) < 1e-9) return tr('Strong', 'ज़्यादा कंप्रेस');
                  return tr('Smallest', 'सबसे छोटा');
                }}
                customMin={1}
                customMax={100}
                customStep={1}
                customUnit="%"
                customLabel={tr('Custom quality (%)', 'कस्टम क्वालिटी (%)')}
                scale={100}
              />
              <CustomNumberSelect
                value={dpi}
                onChange={next => setDpi(next)}
                options={[72, 96, 120, 150, 200]}
                language={language}
                label={tr('Render DPI', 'रेंडर DPI')}
                hint={tr('Lower DPI = smaller file', 'कम DPI = छोटी फाइल')}
                optionLabel={option => `${option} DPI`}
                customMin={24}
                customMax={1200}
                customStep={1}
                customUnit="DPI"
                customLabel={tr('Custom DPI', 'कस्टम DPI')}
              />
            </div>

            {isProcessing && (
              <ProgressBar value={progress} label={status} />
            )}

            <button
              type="button"
              disabled={!info || isProcessing}
              onClick={() => void compress()}
              className={`${PRIMARY_BUTTON} w-full`}
            >
              {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
              {isProcessing ? tr('Compressing…', 'कंप्रेस हो रहा है…') : tr('Compress PDF', 'PDF कंप्रेस करें')}
            </button>
          </Panel>

          {error && <ErrorNote>{error}</ErrorNote>}

          {result && info && (
            <div className={`space-y-3 rounded-2xl border p-3 ${smaller ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-amber-500/30 bg-amber-500/5'}`}>
              {smaller ? (
                <SuccessNote>
                  {tr(`Done — ${Math.abs(savedPercent)}% smaller than the original.`, `हो गया — मूल से ${Math.abs(savedPercent)}% छोटा।`)}
                </SuccessNote>
              ) : (
                <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-200">
                  {tr(
                    'Honest result: this PDF did not get smaller with these settings. Try a lower DPI or stronger compression.',
                    'सच्चा नतीजा: इन सेटिंग्स से यह PDF छोटी नहीं हुई। कम DPI या ज़्यादा कंप्रेसन आज़माएँ।'
                  )}
                </p>
              )}
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2">
                  <p className="text-slate-500">{tr('Original', 'मूल')}</p>
                  <p className="font-mono font-bold text-white">{formatBytes(info.size)}</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-2">
                  <p className="text-slate-500">{tr('Compressed', 'कंप्रेस')}</p>
                  <p className="font-mono font-bold text-white">{formatBytes(result.size)}</p>
                </div>
              </div>
              <p className="text-[10px] text-slate-400">
                {result.pageCount} pages · {result.dpi} DPI · {tr('text will not be selectable', 'टेक्स्ट सेलेक्ट नहीं होगा')}
              </p>
              <button type="button" onClick={download} className={`${SUCCESS_BUTTON} w-full`}>
                <Download className="h-4 w-4" />
                {tr('Download compressed PDF', 'कंप्रेस PDF डाउनलोड करें')}
              </button>
            </div>
          )}

          {info && !isProcessing && (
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
