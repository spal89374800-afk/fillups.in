import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  FileText,
  Loader2,
  Merge,
  RefreshCw,
  Trash2
} from 'lucide-react';
import ToolShell from './shared/ToolShell';
import FileDropZone from './shared/FileDropZone';
import { downloadBlob, formatBytes } from './shared/imageUtils';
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

const MAX_FILES = 20;

type Item = {
  id: string;
  file: File;
  size: number;
  pageCount: number;
  range: string;
};

function itemId() {
  return `merge-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function MergePdfTool({ language, onBack }: ToolProps) {
  const tr = (en: string, hi: string) => (language === 'HI' ? hi : en);
  const [items, setItems] = useState<Item[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ blob: Blob; size: number; pageCount: number } | null>(null);

  useEffect(() => () => {
    // No object URLs are kept for merged PDFs.
  }, []);

  const addFiles = async (files: File[]) => {
    setError('');
    setResult(null);
    const pdfFiles = files.filter(file => /\.pdf$/i.test(file.name) || file.type === 'application/pdf');
    if (!pdfFiles.length) {
      setError(tr('Please choose PDF files.', 'कृपया PDF फ़ाइलें चुनें।'));
      return;
    }
    const available = Math.max(0, MAX_FILES - items.length);
    if (!available) {
      setError(tr(`Maximum ${MAX_FILES} PDFs can be merged at once.`, `एक बार में अधिकतम ${MAX_FILES} PDF मर्ज हो सकती हैं।`));
      return;
    }
    setIsLoading(true);
    const { loadPdf, friendlyPdfError } = await import('./shared/pdfUtils');
    const loaded: Item[] = [];
    const errors: string[] = [];
    for (const file of pdfFiles.slice(0, available)) {
      if (file.size > 100 * 1024 * 1024) {
        errors.push(`${file.name}: larger than 100 MB.`);
        continue;
      }
      try {
        const pdf = await loadPdf(file);
        const pageCount = pdf.numPages;
        await pdf.destroy();
        loaded.push({ id: itemId(), file, size: file.size, pageCount, range: 'all' });
      } catch (loadError) {
        errors.push(`${file.name}: ${friendlyPdfError(loadError)}`);
      }
    }
    if (loaded.length) setItems(previous => [...previous, ...loaded]);
    if (errors.length) setError(errors.join(' '));
    setIsLoading(false);
  };

  const removeItem = (id: string) => {
    setItems(previous => previous.filter(item => item.id !== id));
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

  const updateRange = (id: string, range: string) => {
    setItems(previous => previous.map(item => item.id === id ? { ...item, range } : item));
    setResult(null);
  };

  const merge = async () => {
    if (!items.length || isProcessing) return;
    setIsProcessing(true);
    setError('');
    setResult(null);
    setProgress(0);
    setStatus('');
    try {
      const { parsePageRanges } = await import('./shared/pdfUtils');
      const { PDFDocument } = await import('pdf-lib');
      const output = await PDFDocument.create();
      let totalPages = 0;
      for (let index = 0; index < items.length; index += 1) {
        const item = items[index];
        setStatus(tr(`Merging ${item.file.name}…`, `${item.file.name} मर्ज हो रही है…`));
        const pages = parsePageRanges(item.range, item.pageCount);
        const bytes = new Uint8Array(await item.file.arrayBuffer());
        let source: import('pdf-lib').PDFDocument;
        try {
          source = await PDFDocument.load(bytes);
        } catch (loadError) {
          throw new Error(`${item.file.name}: password-protected PDFs are not supported.`);
        }
        const copied = await output.copyPages(source, pages.map(page => page - 1));
        copied.forEach(page => {
          output.addPage(page);
          totalPages += 1;
        });
        setProgress(Math.round(((index + 1) / items.length) * 100));
      }
      setStatus(tr('Saving merged PDF…', 'मर्ज PDF सेव हो रही है…'));
      const saved = await output.save();
      const blob = new Blob([new Uint8Array(saved)], { type: 'application/pdf' });
      setResult({ blob, size: blob.size, pageCount: totalPages });
      setStatus(tr('Merged PDF ready.', 'मर्ज PDF तैयार है।'));
    } catch (mergeError) {
      setError(mergeError instanceof Error ? mergeError.message : 'Could not merge these PDFs.');
      setStatus('');
    } finally {
      setIsProcessing(false);
    }
  };

  const download = () => {
    if (!result) return;
    downloadBlob(result.blob, 'merged-document.pdf');
  };

  const reset = () => {
    setItems([]);
    setResult(null);
    setError('');
    setStatus('');
    setProgress(0);
  };

  return (
    <ToolShell
      title={tr('Merge PDF', 'PDF मर्ज')}
      subtitle={tr(
        'Join two or more PDFs in your chosen order. Pages are copied without quality loss.',
        'दो या ज़्यादा PDF अपने क्रम में जोड़ें। पेज बिना क्वालिटी लॉस के कॉपी होते हैं।'
      )}
      icon={<Merge className="h-5 w-5" />}
      language={language}
      onBack={onBack}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <FileDropZone
            accept="application/pdf,.pdf"
            multiple
            onFiles={files => void addFiles(files)}
            disabled={isLoading || isProcessing || items.length >= MAX_FILES}
            title={isLoading ? tr('Reading PDFs…', 'PDF पढ़ी जा रही हैं…') : tr('Drop PDFs here or click to choose', 'PDF यहाँ ड्रॉप करें या क्लिक करें')}
            hint={tr('2 or more PDFs · up to 20 files', '2 या ज़्यादा PDF · 20 फाइल तक')}
            icon={isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <FileText className="h-5 w-5" />}
          />

          {items.length > 0 && (
            <Panel>
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-black text-white">{items.length} {tr('PDF(s)', 'PDF')}</p>
                <button type="button" onClick={reset} disabled={isProcessing} className={SECONDARY_BUTTON}>
                  <RefreshCw className="h-3.5 w-3.5" />
                  {tr('Clear', 'हटाएँ')}
                </button>
              </div>
              <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
                {items.map((item, index) => (
                  <div key={item.id} className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/70 p-2">
                    <div className="flex items-center gap-2">
                      <span className="w-5 shrink-0 text-center text-[10px] font-black text-slate-500">{index + 1}</span>
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-rose-300">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] font-bold text-white" title={item.file.name}>{item.file.name}</p>
                        <p className="text-[10px] text-slate-400">{item.pageCount} pages · {formatBytes(item.size)}</p>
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
                        onClick={() => removeItem(item.id)}
                        disabled={isProcessing}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-400 transition hover:text-rose-300"
                        aria-label={tr('Remove', 'हटाएँ')}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <label className="flex items-center gap-2">
                      <span className="shrink-0 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                        {tr('Pages', 'पेज')}
                      </span>
                      <input
                        value={item.range}
                        onChange={event => updateRange(item.id, event.target.value)}
                        placeholder="all or 1-3, 5"
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-[11px] font-semibold text-white outline-none focus:border-fuchsia-400"
                      />
                    </label>
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-slate-500">
                {tr('Tip: use page range to merge only selected pages from a PDF.', 'टिप: किसी PDF के चुने पेज ही मर्ज करने के लिए पेज रेंज लिखें।')}
              </p>
            </Panel>
          )}
        </div>

        <div className="space-y-3">
          <Panel>
            <Field label={tr('Merge order', 'मर्ज क्रम')} hint={tr('Use the up/down arrows to reorder files.', 'फाइलों का क्रम बदलने के लिए ऊपर/नीचे तीर दबाएँ।')}>
              <div className="rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-[11px] font-semibold text-slate-300">
                {items.length
                  ? items.map((item, index) => `${index + 1}. ${item.file.name}`).join(' → ')
                  : tr('Add PDFs to see the merge order.', 'मर्ज क्रम देखने के लिए PDF जोड़ें।')}
              </div>
            </Field>

            {isProcessing && <ProgressBar value={progress} label={status} />}

            <button
              type="button"
              disabled={items.length < 2 || isProcessing}
              onClick={() => void merge()}
              className={`${PRIMARY_BUTTON} w-full`}
            >
              {isProcessing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Merge className="h-4 w-4" />}
              {isProcessing ? tr('Merging…', 'मर्ज हो रहा है…') : tr('Merge PDFs', 'PDF मर्ज करें')}
            </button>
            {items.length === 1 && (
              <p className="text-[10px] font-semibold text-amber-300">
                {tr('Add at least 2 PDFs to merge.', 'मर्ज के लिए कम से कम 2 PDF जोड़ें।')}
              </p>
            )}
          </Panel>

          {error && <ErrorNote>{error}</ErrorNote>}

          {result && (
            <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3">
              <SuccessNote>
                {tr(`Merged ${result.pageCount} pages into one PDF.`, `${result.pageCount} पेज एक PDF में मर्ज हो गए।`)}
              </SuccessNote>
              <p className="text-[11px] text-slate-300">
                {tr('Final size', 'अंतिम साइज़')}: <span className="font-mono font-bold text-white">{formatBytes(result.size)}</span>
              </p>
              <button type="button" onClick={download} className={`${SUCCESS_BUTTON} w-full`}>
                <Download className="h-4 w-4" />
                {tr('Download merged PDF', 'मर्ज PDF डाउनलोड करें')}
              </button>
            </div>
          )}
        </div>
      </div>
    </ToolShell>
  );
}
