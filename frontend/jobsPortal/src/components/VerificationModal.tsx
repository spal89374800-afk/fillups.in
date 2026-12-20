import React from 'react';
import { CheckCircle2, Clock, RefreshCw, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { LanguageType, SyncRunSummary } from '../types';
import { MascotLoader } from './MascotLoader';

interface VerificationModalProps {
  open: boolean;
  onClose: () => void;
  lang: LanguageType;
  summary: SyncRunSummary;
  syncing: boolean;
  onRunSync: () => void;
}

export const VerificationModal: React.FC<VerificationModalProps> = ({
  open,
  onClose,
  lang,
  summary,
  syncing,
  onRunSync
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#0d1526] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {lang === 'en'
                ? '4-Level Date & Official Source Verification Engine'
                : '4-स्तरीय तिथि और आधिकारिक स्रोत सत्यापन प्रणाली'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {lang === 'en'
                ? 'How fillupo.in auto-syncs All-State Yojanas and strictly blocks expired 2024/2025 entries from Active lists.'
                : 'fillupo.in कैसे सभी राज्यों की योजनाएं ऑटो-सिंक करता है और पुरानी समाप्त तारीखों को सक्रिय सूची से बाहर रखता है।'}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Telemetry Summary Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#080e1a] border border-slate-200 dark:border-slate-800">
            <span className="font-mono-num text-xl font-bold text-slate-900 dark:text-white block">
              {summary.totalScanned}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {lang === 'en' ? 'Total Scanned' : 'कुल जाँची गई'}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
            <span className="font-mono-num text-xl font-bold text-emerald-600 dark:text-emerald-400 block">
              {summary.activeCount}
            </span>
            <span className="text-[11px] text-emerald-700 dark:text-emerald-300">
              {lang === 'en' ? 'Verified Running' : 'सक्रिय चालू'}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25">
            <span className="font-mono-num text-xl font-bold text-amber-600 dark:text-amber-400 block">
              {summary.closingSoonCount}
            </span>
            <span className="text-[11px] text-amber-700 dark:text-amber-300">
              {lang === 'en' ? 'Closing <= 7 Days' : '7 दिन में बंद'}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25">
            <span className="font-mono-num text-xl font-bold text-rose-600 dark:text-rose-400 block">
              {summary.closedBlockedCount}
            </span>
            <span className="text-[11px] text-rose-700 dark:text-rose-300">
              {lang === 'en' ? 'Blocked / Closed' : 'बंद / अवरुद्ध'}
            </span>
          </div>
        </div>

        {/* 4 Live Verification Sources & Checks */}
        <div className="space-y-3 text-sm">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#080e1a] border border-slate-200 dark:border-slate-800 flex gap-3">
            <ShieldCheck className="w-5 h-5 text-sky-500 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">
                {lang === 'en'
                  ? `4 Independent Official Sources Auto-Synced Every ${summary.autoSyncIntervalMinutes || 2} Minutes`
                  : `हर ${summary.autoSyncIntervalMinutes || 2} मिनट में 4 आधिकारिक स्रोतों से स्वतः सिंक और सत्यापन`}
              </h3>
              <ul className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 space-y-1 list-disc list-inside">
                {summary.sourcesChecked.map((src, i) => (
                  <li key={i}>{src}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#080e1a] border border-slate-200 dark:border-slate-800 flex gap-3">
            <ShieldAlert className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">
                {lang === 'en' ? 'Anti-2024 Year-Sanity Guard & Strict Official Domain Gate' : 'वर्ष-जाँच सुरक्षा व सख्त आधिकारिक डोमेन जाँच'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                {lang === 'en'
                  ? 'Only verified official government notices matching the live IST year pass into Active. Any 2024 or 2025 notice without an official extension is strictly blocked into Closed.'
                  : 'केवल वर्तमान वर्ष की आधिकारिक सरकारी सूचनाएं ही सक्रिय सूची में जुड़ती हैं। पुरानी 2024/2025 अधिसूचनाएं स्वतः बंद कर दी जाती हैं।'}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#080e1a] border border-slate-200 dark:border-slate-800 flex gap-3">
            <Clock className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">
                {lang === 'en' ? 'Real-Time IST Clock Cutoff & Multi-Source Cross-Check' : 'लाइव IST समय जाँच और मल्टी-सोर्स क्रॉस-चेक'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                {lang === 'en'
                  ? `Compares every fixed closing date against today’s live IST date (${summary.istTime}). Brand-new CM/PM launches are corroborated across multiple sources before auto-publishing.`
                  : `हर अंतिम तिथि की तुलना आज की वास्तविक IST तारीख (${summary.istTime}) से होती है और नई लॉन्च हुई योजनाएं 4 स्रोतों से क्रॉस-चेक होकर स्वतः जुड़ती हैं।`}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#080f1d] border border-slate-200 dark:border-slate-800 flex gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white">
                {lang === 'en' ? 'Live Govt Portal Reachability & Direct Registration Check' : 'लाइव सरकारी पोर्टल और सीधे पंजीकरण पृष्ठ की जाँच'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                {lang === 'en'
                  ? 'Every newly discovered portal is HTTP-probed before admission, mapped directly to its candidate registration/apply page, and expired notices automatically move to Closed.'
                  : 'प्रत्येक नए पोर्टल की लाइव जाँच होती है, सीधे फॉर्म व पंजीकरण पृष्ठ से जोड़ा जाता है और समाप्त योजनाएं स्वतः बंद सूची में चली जाती हैं।'}
              </p>
            </div>
          </div>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
            {lang === 'en' ? 'Last Sync:' : 'अंतिम सिंक:'} {summary.istTime} · {lang === 'en' ? 'Auto-Sync:' : 'ऑटो-सिंक:'} {summary.autoSyncIntervalMinutes || 2}m · {lang === 'en' ? 'Scanned:' : 'स्कैन:'} {summary.liveFeedItemsFetched}
            {typeof summary.newlyDiscoveredCount === 'number' && summary.newlyDiscoveredCount > 0
              ? ` · +${summary.newlyDiscoveredCount} Live`
              : ''}
          </div>

          <button
            onClick={onRunSync}
            disabled={syncing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            {syncing ? (
              <MascotLoader mode="flying" size="xs" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>{syncing ? 'Syncing official sources...' : (lang === 'en' ? 'Run Live Auto-Sync Now' : 'अभी 4-सोर्स सिंक चलाएं')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
