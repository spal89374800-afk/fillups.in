import React, { useEffect, useState, useCallback } from 'react';
import {
  FileText,
  ExternalLink,
  ShieldCheck,
  RefreshCw,
  Search,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import type { LanguageMode } from '../types/job';
import { sanitizeExternalUrl } from '../utils/jobHelpers';

interface DiscoveredOfficialPdf {
  title: string;
  url: string;
  domain: string;
  isTopMatch: boolean;
  sourceEngine: 'live-scan' | 'search-grounding' | 'direct-link';
}

interface OfficialPdfApiResponse {
  ok: boolean;
  source?: 'live-portal-scrape' | 'google-search-grounding' | 'direct-pdf' | 'portal-fallback';
  portalDomain?: string;
  cachedAt?: string;
  pdfs?: DiscoveredOfficialPdf[];
  googlePdfSearchUrl?: string;
  error?: string;
}

interface LiveOfficialPdfPanelProps {
  portalUrl: string;
  directPdfUrl?: string;
  title: string;
  board: string;
  state: string;
  lang: LanguageMode;
  accent?: 'cyan' | 'emerald';
}

function getSafeHost(url: string): string {
  try {
    return new URL(sanitizeExternalUrl(url)).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function LiveOfficialPdfPanel({
  portalUrl,
  directPdfUrl,
  title,
  board,
  state,
  lang,
  accent = 'cyan',
}: LiveOfficialPdfPanelProps) {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [data, setData] = useState<OfficialPdfApiResponse | null>(null);
  const [failed, setFailed] = useState(false);

  const safePortalUrl = sanitizeExternalUrl(portalUrl);
  const fallbackHost = getSafeHost(safePortalUrl);
  const fallbackGoogleSearch = `https://www.google.com/search?q=${encodeURIComponent(
    fallbackHost
      ? `site:${fallbackHost} filetype:pdf ${(board || title || 'recruitment notification').slice(0, 60)}`
      : `${board} ${title} official notification filetype:pdf`
  )}`;

  const fetchOfficialPdfs = useCallback(
    async (forceRefresh: boolean, signal?: AbortSignal) => {
      if (forceRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setFailed(false);

      try {
        const params = new URLSearchParams({
          portalUrl: safePortalUrl,
          title: title.slice(0, 160),
          board: board.slice(0, 100),
          state: state.slice(0, 60),
        });
        if (directPdfUrl && /\.pdf(\?|#|$)/i.test(directPdfUrl)) {
          params.set('directPdfUrl', sanitizeExternalUrl(directPdfUrl));
        }
        if (forceRefresh) {
          params.set('force', '1');
        }

        const resp = await fetch(`/api/official-pdfs?${params.toString()}`, { signal });
        if (!resp.ok) {
          setFailed(true);
          setData(null);
          return;
        }
        const json = (await resp.json()) as OfficialPdfApiResponse;
        if (!signal?.aborted) {
          setData(json);
        }
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setFailed(true);
        setData(null);
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [safePortalUrl, directPdfUrl, title, board, state]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchOfficialPdfs(false, controller.signal);
    return () => controller.abort();
  }, [fetchOfficialPdfs]);

  const validPdfs = (data?.pdfs || []).filter((item) => {
    const safe = sanitizeExternalUrl(item.url);
    return safe.startsWith('https://') || safe.startsWith('http://');
  });

  const topPdf = validPdfs[0] || null;
  const otherPdfs = validPdfs.slice(1);
  const portalDomain = data?.portalDomain || fallbackHost;
  const googlePdfSearchUrl = data?.googlePdfSearchUrl || fallbackGoogleSearch;

  const accentBorder =
    accent === 'emerald'
      ? 'border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/20'
      : 'border-cyan-200 dark:border-cyan-800/60 bg-cyan-50/50 dark:bg-cyan-950/20';

  if (loading) {
    return (
      <section className={`rounded-xl border p-4 ${accentBorder}`}>
        <div className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
          <RefreshCw className="w-4 h-4 text-emerald-600 dark:text-emerald-400 animate-spin shrink-0" />
          <span>
            {lang === 'hi'
              ? `${portalDomain || 'सरकारी पोर्टल'} से लाइव असली Official PDF खोजे जा रहे हैं...`
              : `Scanning ${portalDomain || 'official govt portal'} for live official PDFs...`}
          </span>
        </div>
        <div className="mt-3 space-y-2 animate-pulse">
          <div className="h-11 rounded-lg bg-slate-200/80 dark:bg-slate-800/70" />
          <div className="h-8 rounded-lg bg-slate-200/60 dark:bg-slate-800/50 w-5/6" />
        </div>
      </section>
    );
  }

  return (
    <section className={`rounded-xl border p-4 space-y-3 ${accentBorder}`}>
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-tight">
              {topPdf
                ? lang === 'hi'
                  ? `लाइव असली ऑफिशियल PDF मिले (${validPdfs.length})`
                  : `Live Real Official PDFs Found (${validPdfs.length})`
                : lang === 'hi'
                  ? 'आधिकारिक PDF खोजक (Official PDF Finder)'
                  : 'Official Government PDF Finder'}
            </h3>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 flex flex-wrap items-center gap-1.5">
              <span>
                {lang === 'hi' ? 'सत्यापित डोमेन:' : 'Verified source:'}{' '}
                <strong className="text-emerald-700 dark:text-emerald-300">{portalDomain || 'Official Govt'}</strong>
              </span>
              {data?.source === 'google-search-grounding' && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5 text-cyan-700 dark:text-cyan-300 font-medium">
                    <Sparkles className="w-3 h-3" />
                    <span>{lang === 'hi' ? 'लाइव वेब खोज से प्राप्त' : 'Live Search Verified'}</span>
                  </span>
                </>
              )}
              {data?.source === 'live-portal-scrape' && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-0.5 text-emerald-700 dark:text-emerald-300 font-medium">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{lang === 'hi' ? 'सीधा सरकारी सर्वर स्कैन' : 'Direct Official Server Scan'}</span>
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => fetchOfficialPdfs(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-[#2a3b5a] bg-white dark:bg-[#0d1626] text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#14223a] cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{lang === 'hi' ? 'ताज़ा करें' : 'Refresh Live'}</span>
        </button>
      </div>

      {/* Found Real PDFs */}
      {topPdf ? (
        <div className="space-y-2">
          {/* Top Matched Official PDF Highlight */}
          <div className="rounded-lg bg-white dark:bg-[#091221] border-2 border-emerald-500/70 dark:border-emerald-500/50 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {lang === 'hi'
                    ? `सत्यापित असली PDF · ${topPdf.domain}`
                    : `Verified Real PDF · ${topPdf.domain}`}
                </span>
              </div>
              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug break-words">
                {topPdf.title}
              </p>
            </div>
            <a
              href={sanitizeExternalUrl(topPdf.url)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              <span>{lang === 'hi' ? 'असली PDF खोलें' : 'Open Real PDF'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Additional Live Official PDFs from same Board */}
          {otherPdfs.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                {lang === 'hi'
                  ? 'इस बोर्ड के अन्य ताज़ा ऑफिशियल PDF नोटिस:'
                  : 'More latest official PDF notices from this board:'}
              </div>
              <div className="divide-y divide-slate-200/80 dark:divide-[#1c2b47] rounded-lg border border-slate-200 dark:border-[#1c2b47] bg-white dark:bg-[#091221] overflow-hidden">
                {otherPdfs.map((pdf) => (
                  <a
                    key={pdf.url}
                    href={sanitizeExternalUrl(pdf.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-2.5 px-3 py-2 hover:bg-slate-50 dark:hover:bg-[#101c31] transition-colors group"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <FileText className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-800 dark:text-slate-200 group-hover:text-emerald-700 dark:group-hover:text-emerald-300 leading-snug line-clamp-2">
                          {pdf.title}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {pdf.domain} · PDF
                        </div>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
                      <span>{lang === 'hi' ? 'खोलें' : 'Open'}</span>
                      <ExternalLink className="w-3 h-3" />
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Safe Zero-404 Fallback when govt server restricts direct scan */
        <div className="rounded-lg bg-white dark:bg-[#091221] border border-slate-200 dark:border-[#1c2b47] p-3 space-y-2.5">
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {failed
              ? lang === 'hi'
                ? 'इस सरकारी वेबसाइट का सर्वर अभी धीमा है। नीचे एक क्लिक में सीधा Official PDF नोटिस या आधिकारिक नोटिस बोर्ड खोलें:'
                : 'This government server is currently slow to respond. Open the official PDF notice directly in one click below:'
              : lang === 'hi'
                ? `इस बोर्ड (${portalDomain || 'सरकारी पोर्टल'}) पर PDF लिंक लॉगिन/डायनेमिक पेज के अंदर खुलते हैं। नीचे एक क्लिक में सीधा Official PDF खोजें या नोटिस बोर्ड खोलें:`
                : `This board (${portalDomain || 'official portal'}) serves PDF notices dynamically. Use the 1-click official PDF finder or open the board notice page below:`}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={sanitizeExternalUrl(googlePdfSearchUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
            >
              <Search className="w-3.5 h-3.5" />
              <span>
                {lang === 'hi'
                  ? `सीधा Official PDF खोजें (${portalDomain || 'Govt'})`
                  : `Find Direct Official PDF (${portalDomain || 'Govt'})`}
              </span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href={safePortalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-[#2a3b5a] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#14223a] text-xs font-semibold transition-colors"
            >
              <span>{lang === 'hi' ? 'आधिकारिक नोटिस पेज खोलें' : 'Open Official Notice Page'}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}
    </section>
  );
}
