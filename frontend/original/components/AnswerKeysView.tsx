import React, { useState } from 'react';
import { FileText, ExternalLink, Calendar, Search, ShieldCheck } from 'lucide-react';
import type { LanguageMode, SamvidaJob } from '../types/job';
import { FormFillButton } from './FormFillButton';

interface AnswerKeysViewProps {
  jobs: SamvidaJob[];
  lang: LanguageMode;
  onSelectJob: (job: SamvidaJob) => void;
}

interface AnswerKeyItem {
  id: string;
  titleEn: string;
  titleHi: string;
  boardOrDept: string;
  examDate: string;
  releaseDate: string;
  objectionLastDate: string;
  status: 'Provisional' | 'Final Answer Key' | 'Response Sheet Out';
  officialUrl: string;
  isSamvida: boolean;
}

const SAMPLE_ANSWER_KEYS: AnswerKeyItem[] = [
  {
    id: 'ak-1',
    titleEn: 'UPSSSC PET Official Answer Key & Response Sheet',
    titleHi: 'यूपीएसएसएससी पीईटी आधिकारिक उत्तर कुंजी व रिस्पांस शीट',
    boardOrDept: 'UPSSSC',
    examDate: 'Jan 2026',
    releaseDate: 'Feb 10, 2026',
    objectionLastDate: 'Feb 18, 2026',
    status: 'Final Answer Key',
    officialUrl: 'https://upsssc.gov.in',
    isSamvida: false,
  },
  {
    id: 'ak-2',
    titleEn: 'UP NHM Staff Nurse & ANM CBT Answer Key',
    titleHi: 'यूपी एनएचएम स्टाफ नर्स व एएनएम सीबीटी उत्तर कुंजी',
    boardOrDept: 'UP NHM / State Health Society',
    examDate: 'Jan 2026',
    releaseDate: 'Feb 12, 2026',
    objectionLastDate: 'Feb 20, 2026',
    status: 'Provisional',
    officialUrl: 'https://nhm.up.gov.in',
    isSamvida: true,
  },
  {
    id: 'ak-3',
    titleEn: 'SSC CGL Tier-2 Official Answer Key & Marks',
    titleHi: 'एसएससी सीजीएल टीयर-2 उत्तर कुंजी व अंक',
    boardOrDept: 'Staff Selection Commission (SSC)',
    examDate: 'Jan 2026',
    releaseDate: 'Feb 14, 2026',
    objectionLastDate: 'Feb 22, 2026',
    status: 'Response Sheet Out',
    officialUrl: 'https://ssc.gov.in',
    isSamvida: false,
  },
  {
    id: 'ak-4',
    titleEn: 'BELTRON Data Entry Operator (DEO) CBT Answer Key',
    titleHi: 'बेल्ट्रॉन डाटा एंट्री ऑपरेटर सीबीटी उत्तर कुंजी',
    boardOrDept: 'BSPHCL / BELTRON Bihar',
    examDate: 'Jan 2026',
    releaseDate: 'Feb 08, 2026',
    objectionLastDate: 'Feb 16, 2026',
    status: 'Provisional',
    officialUrl: 'https://bsphcl.co.in',
    isSamvida: true,
  },
  {
    id: 'ak-5',
    titleEn: 'RRB NTPC Graduate Level CBT-1 Answer Key',
    titleHi: 'आरआरबी एनटीपीसी स्नातक स्तर सीबीटी-1 उत्तर कुंजी',
    boardOrDept: 'Railway Recruitment Boards (RRB)',
    examDate: 'Feb 2026',
    releaseDate: 'Feb 24, 2026',
    objectionLastDate: 'March 04, 2026',
    status: 'Provisional',
    officialUrl: 'https://rrcb.gov.in',
    isSamvida: false,
  },
  {
    id: 'ak-6',
    titleEn: 'KGMU Lucknow Nursing Officer Exam Answer Key',
    titleHi: 'केजीएमयू लखनऊ नर्सिंग ऑफिसर परीक्षा उत्तर कुंजी',
    boardOrDept: 'King George\'s Medical University',
    examDate: 'Feb 2026',
    releaseDate: 'Feb 20, 2026',
    objectionLastDate: 'Feb 28, 2026',
    status: 'Final Answer Key',
    officialUrl: 'https://kgmu.org',
    isSamvida: true,
  },
  {
    id: 'ak-7',
    titleEn: 'UP Police Constable Recruitment Written Exam Answer Key',
    titleHi: 'यूपी पुलिस कांस्टेबल भर्ती लिखित परीक्षा उत्तर कुंजी',
    boardOrDept: 'UPPRPB',
    examDate: 'Feb 2026',
    releaseDate: 'Feb 25, 2026',
    objectionLastDate: 'March 05, 2026',
    status: 'Provisional',
    officialUrl: 'https://uppbpb.gov.in',
    isSamvida: false,
  },
  {
    id: 'ak-8',
    titleEn: 'MP NHM Community Health Officer (CHO) Answer Key',
    titleHi: 'एमपी एनएचएम कम्युनिटी हेल्थ ऑफिसर (सीएचओ) उत्तर कुंजी',
    boardOrDept: 'NHM Madhya Pradesh',
    examDate: 'Feb 2026',
    releaseDate: 'Feb 18, 2026',
    objectionLastDate: 'Feb 26, 2026',
    status: 'Provisional',
    officialUrl: 'https://mponline.gov.in',
    isSamvida: true,
  },
  {
    id: 'ak-9',
    titleEn: 'AIIMS Norcet Nursing Officer Stage-1 Answer Key',
    titleHi: 'एम्स नॉर्सेट नर्सिंग ऑफिसर चरण-1 उत्तर कुंजी',
    boardOrDept: 'AIIMS New Delhi',
    examDate: 'Feb 2026',
    releaseDate: 'Feb 22, 2026',
    objectionLastDate: 'March 02, 2026',
    status: 'Final Answer Key',
    officialUrl: 'https://aiimsexams.ac.in',
    isSamvida: false,
  },
  {
    id: 'ak-10',
    titleEn: 'Haryana Kaushal Rozgar (HKRN) Data Operator Answer Key',
    titleHi: 'हरियाणा कौशल रोजगार निगम डाटा ऑपरेटर उत्तर कुंजी',
    boardOrDept: 'HKRNL Chandigarh',
    examDate: 'Jan 2026',
    releaseDate: 'Feb 05, 2026',
    objectionLastDate: 'Feb 12, 2026',
    status: 'Provisional',
    officialUrl: 'https://hkrnl.hrhry.in',
    isSamvida: true,
  },
  {
    id: 'ak-11',
    titleEn: 'IBPS PO Mains Exam Response Sheet & Answer Key',
    titleHi: 'आईबीपीएस पीओ मुख्य परीक्षा रिस्पांस शीट व उत्तर कुंजी',
    boardOrDept: 'Institute of Banking Personnel Selection (IBPS)',
    examDate: 'Jan 2026',
    releaseDate: 'Feb 02, 2026',
    objectionLastDate: 'Feb 10, 2026',
    status: 'Response Sheet Out',
    officialUrl: 'https://ibps.in',
    isSamvida: false,
  },
  {
    id: 'ak-12',
    titleEn: 'BECIL Multi-Tasking Staff (MTS) CBT Answer Key',
    titleHi: 'बेसिल मल्टी-टास्किंग स्टाफ सीबीटी उत्तर कुंजी',
    boardOrDept: 'Broadcast Engineering Consultants India Limited',
    examDate: 'Jan 2026',
    releaseDate: 'Jan 30, 2026',
    objectionLastDate: 'Feb 07, 2026',
    status: 'Final Answer Key',
    officialUrl: 'https://becil.com',
    isSamvida: true,
  },
];

export function AnswerKeysView({ lang, onSelectJob }: AnswerKeysViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'samvida' | 'permanent'>('all');

  const filteredKeys = SAMPLE_ANSWER_KEYS.filter((item) => {
    if (filterType === 'samvida' && !item.isSamvida) return false;
    if (filterType === 'permanent' && item.isSamvida) return false;
    if (!searchTerm.trim()) return true;
    const query = searchTerm.toLowerCase();
    return (
      item.titleEn.toLowerCase().includes(query) ||
      item.titleHi.toLowerCase().includes(query) ||
      item.boardOrDept.toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-cyan-900/20 via-blue-900/10 to-transparent p-6 rounded-2xl border border-cyan-500/20">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 mb-3 border border-cyan-500/20">
            <ShieldCheck className="w-3.5 h-3.5" />
            {lang === 'hi' ? 'आधिकारिक उत्तर कुंजी व रिस्पांस शीट' : 'Official Answer Keys & Response Sheets'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-2">
            {lang === 'hi' ? 'परीक्षा उत्तर कुंजी (Answer Keys) 2026' : 'Exam Answer Keys & Objection Tracker 2026'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {lang === 'hi'
              ? 'सभी केंद्रीय, राज्य और संविदा परीक्षाओं की प्रोविजनल व फाइनल उत्तर कुंजी, रिस्पांस शीट और ऑनलाइन आपत्ति (Objection) दर्ज करने की तिथियां यहाँ जांचें।'
              : 'Check provisional and final answer keys, response sheets, and objection window deadlines for all Central, State, and Samvida recruitment exams.'}
          </p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-[#0d1626] p-4 rounded-xl border border-slate-200 dark:border-[#1c2a44]">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={lang === 'hi' ? 'परीक्षा या बोर्ड का नाम खोजें...' : 'Search exam name or board...'}
            className="w-full pl-9 pr-4 py-2 rounded-lg bg-slate-50 dark:bg-[#121e33] border border-slate-200 dark:border-[#223554] text-xs sm:text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setFilterType('all')}
            className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filterType === 'all'
                ? 'bg-cyan-600 text-white'
                : 'bg-slate-100 dark:bg-[#121e33] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {lang === 'hi' ? 'सभी' : 'All'}
          </button>
          <button
            type="button"
            onClick={() => setFilterType('samvida')}
            className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filterType === 'samvida'
                ? 'bg-cyan-600 text-white'
                : 'bg-slate-100 dark:bg-[#121e33] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {lang === 'hi' ? 'संविदा' : 'Samvida'}
          </button>
          <button
            type="button"
            onClick={() => setFilterType('permanent')}
            className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              filterType === 'permanent'
                ? 'bg-cyan-600 text-white'
                : 'bg-slate-100 dark:bg-[#121e33] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {lang === 'hi' ? 'परमानेंट' : 'Permanent'}
          </button>
        </div>
      </div>

      {/* Answer Key Cards List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredKeys.map((item) => (
          <div
            key={item.id}
            className="bg-white dark:bg-[#0d1626] rounded-xl p-5 border border-slate-200 dark:border-[#1c2a44] shadow-xs hover:border-cyan-500/50 transition-all flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
                  {item.boardOrDept}
                </span>
                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-md ${
                    item.status === 'Final Answer Key'
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {item.status}
                </span>
              </div>

              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {lang === 'hi' ? item.titleHi : item.titleEn}
              </h2>

              <div className="grid grid-cols-2 gap-2 pt-2 text-xs text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-[#16243b]">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-cyan-500" />
                  <span>{lang === 'hi' ? `जारी तिथि: ${item.releaseDate}` : `Released: ${item.releaseDate}`}</span>
                </div>
                <div className="flex items-center gap-1.5 font-medium text-amber-600 dark:text-amber-400">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{lang === 'hi' ? `आपत्ति अंतिम तिथि: ${item.objectionLastDate}` : `Objection Deadline: ${item.objectionLastDate}`}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-[#16243b]">
              <span className="text-xs font-medium text-slate-500">
                {item.isSamvida ? (lang === 'hi' ? 'संविदा परीक्षा' : 'Samvida Exam') : (lang === 'hi' ? 'केंद्रीय/राज्य परीक्षा' : 'Permanent Exam')}
              </span>
              <a
                href={item.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition-colors"
              >
                <span>{lang === 'hi' ? 'उत्तर कुंजी डाउनलोड करें' : 'Download Answer Key'}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <FormFillButton
                lang={lang}
                name={lang === 'hi' ? item.titleHi : item.titleEn}
                slug={item.id}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
