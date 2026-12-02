import { useEffect, useState } from 'react';
import {
  Download,
  FileArchive,
  FileText,
  Loader2,
  RefreshCw,
  Scissors,
  Trash2
} from 'lucide-react';
import ToolShell from './shared/ToolShell';
import FileDropZone from './shared/FileDropZone';
import { downloadBlob, downloadZip, formatBytes } from './shared/imageUtils';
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

const MAX_PAGES = 200;

type PdfInfo = { file: File; pageCount: number; size: number };
type SplitPart = { name: string; blob: Blob; size: number; pages: number[] };
type SplitMode = 'every' | 'everyN' | 'ranges' | 'extract';

function chunkPages(total: number, size: number) {
  const chunks: number[][] = [];
  for (let start = 1; start <= total; start += size) {
    const chunk: number[] = [];
    for (let page = start; page < start + size && page <= total; page += 1) chunk.push(page);
    chunks.push(chunk);
  }
  return chunks;
}

export default function SplitPdfTool({ language, onBack }: ToolProps) {
  const tr = (en: string, hi: string) => (language === 'HI' ? hi : en);
  const [info, setInfo] = useState<PdfInfo | null>(null);
  const [mode, setMode] = useState<SplitMode>('every');
  const [everyN, setEveryN] = useState('2');
  const [ranges, setRanges] = useState('1-3, 4-7');
  const [extract, setExtract] = useState('1-3');
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [parts, setParts] = useState<SplitPart[]>([]);

  useEffect(() => () => {
    // No object URLs are kept; parts are downloaded from blobs.
  }, []);

  const loadFile = async (file: File) => {
    setError('');
    setParts([]);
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
      setInfo(null);
      setError(friendlyPdfError(loadError));
    } finally {
      setIsLoading(false);
    }
  };

  const split = async () => {
    if (!info || isProcessing) return;
    let pageGroups: number[][] = [];
    try {
      const { parsePageRanges, parseSplitRanges } = await import('./shared/pdfUtils');
      if (mode === 'every') {
        pageGroups = Array.from({ length: info.pageCount }, (_, index) => [index + 1]);
      } else if (mode === 'everyN') {
        const size = Math.max(1, Math.floor(Number(everyN)));
        if (!Number.isFinite(size) || size < 1) throw new Error('Enter a valid number of pages per file.');
        pageGroups = chunkPages(info.pageCount, size);
      } else if (mode === 'ranges') {
        pageGroups = parseSplitRanges(ranges, info.pageCount);
      } else {
        pageGroups = [parsePageRanges(extract, info.pageCount)];
      }
    } catch (parseError) {
      setError(parseError instanceof Error ? parseError.message : 'Enter a valid page selection.');
      return;
    }

    setIsProcessing(true);
    setError('');
    setParts([]);
    setProgress(0);
    try {
      const { PDFDocument } = await import('pdf-lib');
      const bytes = new Uint8Array(await info.file.arrayBuffer());
      let source: import('pdf-lib').PDFDocument;
      try {
        source = await PDFDocument.load(bytes);
      } catch {
        throw new Error('Password-protected PDFs are not supported. Remove the password first.');
      }
      const outputParts: SplitPart[] = [];
      for (let index = 0; index < pageGroups.length; index += 1) {
        const pages = pageGroups[index];
        setStatus(tr(`Creating part ${index + 1} of ${pageGroups.length}…`, `भाग ${index + 1} / ${pageGroups.length} बन रहा है…`));
        const doc = await PDFDocument.create();
        const copied = await doc.copyPages(source, pages.map(page => page - 1));
        copied.forEach(page => doc.addPage(page));
        const saved = await doc.save();
        const blob = new Blob([new Uint8Array(saved)], { type: 'application/pdf' });
        outputParts.push({
          name: mode === 'extract'
            ? 'extracted-pages.pdf'
            : `document-part-${String(index + 1).padStart(2, '0')}.pdf`,
          blob,
          size: blob.size,
          pages
        });
        setParts([...outputParts]);
        setProgress(Math.round(((index + 1) / pageGroups.length) * 100));
      }
      setStatus(tr('All parts are ready.', 'सभी भाग तैयार हैं।'));
    } catch (splitError) {
      setError(splitError instanceof Error ? splitError.message : 'Could not split this PDF.');
      setStatus('');
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadOne = (part: SplitPart) => {
    downloadBlob(part.blob, part.name);
  };

  const downloadAll = async () => {
    if (!parts.length) return;
    if (parts.length === 1) {
      downloadOne(parts[0]);
      return;
    }
    await downloadZip(parts.map(part => ({ name: part.name, blob: part.blob })), 'split-pdf-parts.zip');
  };

  const reset = () => {
    setInfo(null);
    setParts([]);
    setError('');
    setStatus('');
    setProgress(0);
  };

  return (
    <ToolShell
      title={tr('Split PDF', 'PDF स्प्लिट')}
      subtitle={tr(
        'Split every page, every N pages, custom ranges, or extract selected pages.',
        'हर पेज, हर N पेज, कस्टम रेंज या चुने पेज अलग करें।'
      )}
      icon={<Scissors className="h-5 w-5" />}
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
              hint={tr('Up to 200 pages · max 100 MB', '200 पेज तक · अधिकतम 100 MB')}
              icon={isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Scissors className="h-5 w-5" />}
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
              <div className="flex flex-wrap gap-1.5">
                {Array.from({ length: Math.min(info.pageCount, 40) }, (_, index) => index + 1).map(page => (
                  <span key={page} className="rounded-md border border-slate-800 bg-slate-950 px-2 py-1 text-[10px] font-mono font-bold text-slate-400">
                    {page}
                  </span>
                ))}
                {info.pageCount > 40 && (
                  <span className="rounded-md border border-slate-800 bg-slate-950 px-2 py-1 text-[10px] font-bold text-slate-500">
                    +{info.pageCount - 40}
                  </span>
                )}
              </div>
            </Panel>
          )}
        </div>

        <div className="space-y-3">
          <Panel>
            <Field label={tr('Split mode', 'स्प्लिट मोड')}>
              <select value={mode} onChange={event => setMode(event.target.value as SplitMode)} className={INPUT_CLASS}>
                <option value="every">{tr('Every page separate', 'हर पेज अलग')}</option>
                <option value="everyN">{tr('Every N pages', 'हर N पेज')}</option>
                <option value="ranges">{tr('Custom ranges (one file per range)', 'कस्टम रेंज (हर रेंज की अलग फाइल)')}</option>
                <option value="extract">{tr('Extract selected pages into one PDF', 'चुने पेज एक PDF में निकालें')}</option>
              </select>
            </Field>

            {mode === 'everyN' && (
              <Field label={tr('Pages per file', 'प्रति फाइल पेज')} hint={tr('Example: 5', 'उदाहरण: 5')}>
                <input
                  type="number"
                  min={1}
                  max={info?.pageCount || 200}
                  value={everyN}
                  onChange={event => setEveryN(event.target.value)}
                  className={INPUT_CLASS}
                />
              </Field>
            )}

            {mode === 'ranges' && (
              <Field
                label={tr('Ranges', 'रेंज')}
                hint={tr('Each comma-separated range becomes a separate PDF. Example: 1-3, 4-7, 8', 'हर कॉमा वाली रेंज अलग PDF बनेगी। उदाहरण: 1-3, 4-7, 8')}
              >
                <input value={ranges} onChange={event => setRanges(event.target.value)} className={INPUT_CLASS} />
              </Field>
            )}

            {mode === 'extract' && (
              <Field
                label={tr('Pages to extract', 'निकालने के पेज')}
                hint={tr('Example: 1-3, 5, 8-10', 'उदाहरण: 1-3, 5, 8-10')}
              >
                <input value={extract} onChange={event => setExtract(event.target.value)} className={INPUT_CLASS} />
              </Field>
            )}

            {isProcessing && <ProgressBar value={progress} label={status} />}

            <button
              type="button"
              disabled={!info || isProcessing}
              onClick={() => void split()}
              className={`${PRIMARY_BUTTON} w-full`}
            >
              {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Scissors className="h-4 w-4" />}
              {isProcessing ? tr('Splitting…', 'स्प्लिट हो रहा है…') : tr('Split PDF', 'PDF स्प्लिट करें')}
            </button>
          </Panel>

          {error && <ErrorNote>{error}</ErrorNote>}

          {parts.length > 0 && (
            <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3">
              <SuccessNote>
                {tr(`${parts.length} PDF part(s) ready.`, `${parts.length} PDF भाग तैयार हैं।`)}
              </SuccessNote>
              <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {parts.map(part => (
                  <div key={part.name} className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-2">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-rose-300">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-bold text-white">{part.name}</p>
                      <p className="text-[10px] text-slate-400">
                        {tr('Pages', 'पेज')} {part.pages.join(', ')} · {formatBytes(part.size)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadOne(part)}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      aria-label={tr('Download', 'डाउनलोड')}
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <button type="button" onClick={() => void downloadAll()} className={`${SUCCESS_BUTTON} w-full`}>
                {parts.length > 1 ? <FileArchive className="h-4 w-4" /> : <Download className="h-4 w-4" />}
                {parts.length > 1 ? tr('Download all (ZIP)', 'सभी डाउनलोड करें (ZIP)') : tr('Download PDF', 'PDF डाउनलोड करें')}
              </button>
            </div>
          )}

          {info && parts.length === 0 && !isProcessing && (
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
