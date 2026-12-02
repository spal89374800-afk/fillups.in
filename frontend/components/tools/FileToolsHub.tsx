import { lazy, Suspense, useState } from 'react';
import type { ComponentType, LazyExoticComponent } from 'react';
import {
  Crop,
  FileDown,
  FileImage,
  ImageDown,
  Images,
  Loader2,
  Merge,
  Scaling,
  Scissors,
  Sparkles,
  Wand2,
  X
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Language, ToolId, ToolProps } from './shared/types';

const ImageCompressTool = lazy(() => import('./ImageCompressTool'));
const ImageResizeTool = lazy(() => import('./ImageResizeTool'));
const CropTool = lazy(() => import('./CropTool'));
const BackgroundRemoverTool = lazy(() => import('./BackgroundRemoverTool'));
const PdfCompressTool = lazy(() => import('./PdfCompressTool'));
const PdfToImageTool = lazy(() => import('./PdfToImageTool'));
const JpgToPdfTool = lazy(() => import('./JpgToPdfTool'));
const MergePdfTool = lazy(() => import('./MergePdfTool'));
const SplitPdfTool = lazy(() => import('./SplitPdfTool'));

const TOOL_COMPONENTS: Record<ToolId, LazyExoticComponent<ComponentType<ToolProps>>> = {
  'image-compress': ImageCompressTool,
  'image-resize': ImageResizeTool,
  'image-crop': CropTool,
  'background-remover': BackgroundRemoverTool,
  'pdf-compress': PdfCompressTool,
  'pdf-to-image': PdfToImageTool,
  'jpg-to-pdf': JpgToPdfTool,
  'merge-pdf': MergePdfTool,
  'split-pdf': SplitPdfTool
};

type ToolDefinition = {
  id: ToolId;
  group: 'photo' | 'pdf';
  title: string;
  titleHi: string;
  description: string;
  descriptionHi: string;
  icon: LucideIcon;
};

const TOOLS: ToolDefinition[] = [
  {
    id: 'image-compress',
    group: 'photo',
    title: 'Image Compress',
    titleHi: 'इमेज कंप्रेस',
    description: 'Reduce size or hit an exact KB target.',
    descriptionHi: 'साइज़ कम करें या सटीक KB टारगेट पाएँ।',
    icon: ImageDown
  },
  {
    id: 'image-resize',
    group: 'photo',
    title: 'Image Resize',
    titleHi: 'इमेज रीसाइज़',
    description: 'Exact px, cm, inch, mm, pt or pica + DPI.',
    descriptionHi: 'px, cm, inch, mm, pt या pica में सटीक साइज़ + DPI।',
    icon: Scaling
  },
  {
    id: 'image-crop',
    group: 'photo',
    title: 'Crop',
    titleHi: 'क्रॉप',
    description: 'Crop with px, cm, inch or mm + DPI.',
    descriptionHi: 'px, cm, inch या mm + DPI के साथ क्रॉप।',
    icon: Crop
  },
  {
    id: 'background-remover',
    group: 'photo',
    title: 'Background Remover',
    titleHi: 'बैकग्राउंड रिमूवर',
    description: 'AI portrait cut-out with any background.',
    descriptionHi: 'AI पोर्ट्रेट कटआउट, किसी भी बैकग्राउंड के साथ।',
    icon: Wand2
  },
  {
    id: 'pdf-compress',
    group: 'pdf',
    title: 'PDF Compress',
    titleHi: 'PDF कंप्रेस',
    description: 'Shrink scanned or image PDFs.',
    descriptionHi: 'स्कैन या इमेज PDF छोटी करें।',
    icon: FileDown
  },
  {
    id: 'pdf-to-image',
    group: 'pdf',
    title: 'PDF to Image',
    titleHi: 'PDF से इमेज',
    description: 'Choose pages, DPI and exact width.',
    descriptionHi: 'पेज, DPI और सटीक चौड़ाई चुनें।',
    icon: FileImage
  },
  {
    id: 'jpg-to-pdf',
    group: 'pdf',
    title: 'JPG to PDF',
    titleHi: 'JPG से PDF',
    description: 'Combine photos with page size and margins.',
    descriptionHi: 'फोटो को पेज साइज़ और मार्जिन के साथ जोड़ें।',
    icon: Images
  },
  {
    id: 'merge-pdf',
    group: 'pdf',
    title: 'Merge PDF',
    titleHi: 'PDF मर्ज',
    description: 'Join PDFs in your order, without quality loss.',
    descriptionHi: 'PDF अपने क्रम में जोड़ें, बिना क्वालिटी लॉस।',
    icon: Merge
  },
  {
    id: 'split-pdf',
    group: 'pdf',
    title: 'Split PDF',
    titleHi: 'PDF स्प्लिट',
    description: 'Split pages, ranges or extract selected pages.',
    descriptionHi: 'पेज, रेंज या चुने पेज अलग करें।',
    icon: Scissors
  }
];

function ToolGroup({
  label,
  tools,
  language,
  onSelect
}: {
  label: string;
  tools: ToolDefinition[];
  language: Language;
  onSelect: (id: ToolId) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-500">{label}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {tools.map(tool => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onSelect(tool.id)}
              className="group flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-3 text-left transition hover:-translate-y-0.5 hover:border-fuchsia-400/50 hover:bg-slate-900"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-fuchsia-500/25 bg-fuchsia-500/10 text-fuchsia-300 transition group-hover:bg-fuchsia-500/20">
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-black text-white">
                  {language === 'HI' ? tool.titleHi : tool.title}
                </span>
                <span className="mt-0.5 block text-[10px] leading-snug text-slate-400">
                  {language === 'HI' ? tool.descriptionHi : tool.description}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function FileToolsHub({
  language,
  onClose
}: {
  language: Language;
  onClose: () => void;
}) {
  const tr = (en: string, hi: string) => (language === 'HI' ? hi : en);
  // The hub keeps one tool mounted at a time. Each tool is a separate lazy chunk.
  const [activeTool, setActiveTool] = useState<ToolId | null>(null);
  const ActiveTool = activeTool ? TOOL_COMPONENTS[activeTool] : null;

  if (ActiveTool) {
    return (
      <Suspense
        fallback={
          <div className="flex min-h-32 items-center justify-center gap-2 rounded-3xl border border-fuchsia-500/25 bg-slate-950/95 text-sm text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>{tr('Loading tool…', 'टूल लोड हो रहा है…')}</span>
          </div>
        }
      >
        <ActiveTool language={language} onBack={() => setActiveTool(null)} />
      </Suspense>
    );
  }

  const photoTools = TOOLS.filter(tool => tool.group === 'photo');
  const pdfTools = TOOLS.filter(tool => tool.group === 'pdf');

  return (
    <section className="w-full rounded-3xl border border-fuchsia-500/25 bg-slate-950/95 p-4 text-left shadow-2xl shadow-fuchsia-950/20 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-fuchsia-400/30 bg-fuchsia-500/15 text-fuchsia-300">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-black text-white sm:text-lg">
                {tr('Photo & PDF Tools', 'फोटो और PDF टूल्स')}
              </h3>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-emerald-300">
                {tr('9 tools', '9 टूल्स')}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              {tr(
                'No login, no upload. Every file is processed inside your browser.',
                'बिना लॉगिन, बिना अपलोड। हर फ़ाइल आपके ब्राउज़र में ही प्रोसेस होती है।'
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-300 transition hover:bg-slate-800 hover:text-white"
          aria-label={tr('Close tools', 'टूल्स बंद करें')}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-4 space-y-4">
        <ToolGroup label={tr('Photo tools · 4', 'फोटो टूल्स · 4')} tools={photoTools} language={language} onSelect={setActiveTool} />
        <ToolGroup label={tr('PDF tools · 5', 'PDF टूल्स · 5')} tools={pdfTools} language={language} onSelect={setActiveTool} />
      </div>

      <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-900/50 px-3 py-2.5 text-[10px] leading-relaxed text-slate-400">
        {tr(
          'Works on JPG, PNG, WebP and PDF. Limits: 10 images / 20 PDFs per batch, 25 MB per image, 100 MB per PDF. Password-protected PDFs are rejected. PDF compression turns pages into images, so text becomes non-searchable.',
          'JPG, PNG, WebP और PDF पर काम करता है। सीमाएँ: एक बार में 10 इमेज / 20 PDF, हर इमेज 25 MB, हर PDF 100 MB। पासवर्ड वाली PDF अस्वीकार होंगी। PDF कंप्रेस में पेज इमेज बनते हैं, इसलिए टेक्स्ट सर्च नहीं होगा।'
        )}
      </div>
    </section>
  );
}
