import React, { useState } from 'react';
import { BookOpen, ExternalLink, Download, Search, CheckCircle2 } from 'lucide-react';
import type { LanguageMode } from '../types/job';
import { FormFillButton } from './FormFillButton';

interface SyllabusHubViewProps {
  lang: LanguageMode;
}

interface SyllabusItem {
  id: string;
  examNameEn: string;
  examNameHi: string;
  category: 'Central Govt' | 'State PSC & Police' | 'Banking & Insurance' | 'Teaching & TET' | 'Admissions & Entrance' | 'Samvida / Technical';
  totalMarks: string;
  duration: string;
  subjects: string[];
  pdfUrl: string;
}

const SAMPLE_SYLLABUS_LIST: SyllabusItem[] = [
  {
    id: 'syl-1',
    examNameEn: 'UPSC Civil Services Prelims & Mains Syllabus',
    examNameHi: 'यूपीएससी सिविल सेवा प्रारंभिक व मुख्य परीक्षा पाठ्यक्रम',
    category: 'Central Govt',
    totalMarks: '2025 Marks (Mains) + 400 (Prelims)',
    duration: '2 Hours per Paper',
    subjects: ['General Studies Paper 1', 'CSAT Paper 2', 'Essay', 'Optional Subjects'],
    pdfUrl: 'https://upsc.gov.in',
  },
  {
    id: 'syl-2',
    examNameEn: 'SSC CGL Tier-1 & Tier-2 Complete Syllabus',
    examNameHi: 'एसएससी सीजीएल टीयर-1 व टीयर-2 पूर्ण पाठ्यक्रम',
    category: 'Central Govt',
    totalMarks: '390 Marks',
    duration: '1 Hour (Tier-1) / 2h 15m (Tier-2)',
    subjects: ['Quantitative Aptitude', 'Reasoning', 'English Language', 'General Awareness', 'Computer Knowledge'],
    pdfUrl: 'https://ssc.gov.in',
  },
  {
    id: 'syl-3',
    examNameEn: 'UP Police Constable & SI Recruitment Syllabus',
    examNameHi: 'यूपी पुलिस कांस्टेबल व एसआई भर्ती पाठ्यक्रम',
    category: 'State PSC & Police',
    totalMarks: '300 Marks (150 Questions)',
    duration: '2 Hours',
    subjects: ['General Knowledge', 'Numerical & Mental Ability', 'Mental Aptitude / IQ', 'General Hindi'],
    pdfUrl: 'https://uppbpb.gov.in',
  },
  {
    id: 'syl-4',
    examNameEn: 'UP NHM Staff Nurse & ANM CBT Exam Syllabus',
    examNameHi: 'यूपी एनएचएम स्टाफ नर्स व एएनएम सीबीटी परीक्षा पाठ्यक्रम',
    category: 'Samvida / Technical',
    totalMarks: '100 Marks (80 Technical + 20 General)',
    duration: '2 Hours',
    subjects: ['Midwifery & Nursing', 'Community Health Nursing', 'General Aptitude', 'General Awareness'],
    pdfUrl: 'https://nhm.up.gov.in',
  },
  {
    id: 'syl-5',
    examNameEn: 'CUET UG Complete Syllabus & Exam Pattern',
    examNameHi: 'सीयूईटी यूजी पूर्ण पाठ्यक्रम व परीक्षा पैटर्न',
    category: 'Admissions & Entrance',
    totalMarks: 'As per Domain Subjects Chosen',
    duration: '45–60 Minutes per Test',
    subjects: ['Language Tests (Section IA & IB)', 'Domain-Specific Subjects (27 Subjects)', 'General Test'],
    pdfUrl: 'https://exams.nta.ac.in/CUET-UG/',
  },
  {
    id: 'syl-6',
    examNameEn: 'IBPS PO & Clerk Prelims & Mains Syllabus',
    examNameHi: 'आईबीपीएस पीओ व क्लर्क प्रारंभिक व मुख्य परीक्षा पाठ्यक्रम',
    category: 'Banking & Insurance',
    totalMarks: '100 (Prelims) / 200 (Mains)',
    duration: '1 Hour (Prelims)',
    subjects: ['Reasoning Ability', 'Quantitative Aptitude', 'English Language', 'Computer Aptitude', 'Banking Awareness'],
    pdfUrl: 'https://ibps.in',
  },
  {
    id: 'syl-7',
    examNameEn: 'CTET Paper 1 & Paper 2 Syllabus',
    examNameHi: 'सीटीईटी पेपर 1 व पेपर 2 पाठ्यक्रम',
    category: 'Teaching & TET',
    totalMarks: '150 Marks (150 MCQs)',
    duration: '2.5 Hours',
    subjects: ['Child Development & Pedagogy', 'Language I & II', 'Mathematics', 'Environmental Studies'],
    pdfUrl: 'https://ctet.nic.in',
  },
  {
    id: 'syl-8',
    examNameEn: 'RRB NTPC CBT-1 & CBT-2 Syllabus',
    examNameHi: 'आरआरबी एनटीपीसी सीबीटी-1 व सीबीटी-2 पाठ्यक्रम',
    category: 'Central Govt',
    totalMarks: '100 (CBT-1) / 120 (CBT-2)',
    duration: '90 Minutes',
    subjects: ['Mathematics', 'General Intelligence & Reasoning', 'General Awareness'],
    pdfUrl: 'https://rrcb.gov.in',
  },
  {
    id: 'syl-9',
    examNameEn: 'BELTRON Data Entry Operator (DEO) CBT Syllabus',
    examNameHi: 'बेल्ट्रॉन डाटा एंट्री ऑपरेटर सीबीटी पाठ्यक्रम',
    category: 'Samvida / Technical',
    totalMarks: '60 Marks (Computer MCQ)',
    duration: '60 Minutes',
    subjects: ['MS Office (Word, Excel)', 'Internet & Networking', 'Basic Hardware & OS', 'IT Trends'],
    pdfUrl: 'https://bsphcl.co.in',
  },
  {
    id: 'syl-10',
    examNameEn: 'NEET UG Complete Biology, Physics & Chemistry Syllabus',
    examNameHi: 'नीट यूजी जीव विज्ञान, भौतिकी व रसायन विज्ञान पाठ्यक्रम',
    category: 'Admissions & Entrance',
    totalMarks: '720 Marks (200 Questions)',
    duration: '3h 20m',
    subjects: ['Physics (Class 11 & 12)', 'Chemistry (Organic, Inorganic, Physical)', 'Biology (Botany & Zoology)'],
    pdfUrl: 'https://exams.nta.ac.in/NEET/',
  },
  {
    id: 'syl-11',
    examNameEn: 'BPSC TRE School Teacher (PRT, TGT, PGT) Syllabus',
    examNameHi: 'बीपीएससी टीआरई स्कूल शिक्षक पाठ्यक्रम',
    category: 'Teaching & TET',
    totalMarks: '150 Marks',
    duration: '2.5 Hours',
    subjects: ['Language Qualification (Qualifying)', 'General Studies & Elementary Math', 'Subject Specific (Math/Science/SST/Hindi)'],
    pdfUrl: 'https://bpsc.bih.nic.in',
  },
  {
    id: 'syl-12',
    examNameEn: 'UPSSSC Junior Assistant & VDO Syllabus',
    examNameHi: 'यूपीएसएसएससी कनिष्ठ सहायक व वीडीओ पाठ्यक्रम',
    category: 'State PSC & Police',
    totalMarks: '100 Marks',
    duration: '2 Hours',
    subjects: ['Hindi Sahitya & Vyakaran', 'General Intelligence', 'General Awareness (UP Special)', 'Computer Knowledge'],
    pdfUrl: 'https://upsssc.gov.in',
  },
];

export function SyllabusHubView({ lang }: SyllabusHubViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = [
    'All',
    'Central Govt',
    'State PSC & Police',
    'Banking & Insurance',
    'Teaching & TET',
    'Admissions & Entrance',
    'Samvida / Technical',
  ];

  const filteredSyllabus = SAMPLE_SYLLABUS_LIST.filter((item) => {
    if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return (
      item.examNameEn.toLowerCase().includes(q) ||
      item.examNameHi.toLowerCase().includes(q) ||
      item.subjects.some((s) => s.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-900/20 via-cyan-900/10 to-transparent p-6 rounded-2xl border border-emerald-500/20">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mb-3 border border-emerald-500/20">
            <BookOpen className="w-3.5 h-3.5" />
            {lang === 'hi' ? 'पाठ्यक्रम व परीक्षा पैटर्न हब' : 'Official Syllabus & Exam Pattern Hub'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-2">
            {lang === 'hi' ? 'सिलेबस और एग्जाम पैटर्न 2026' : 'Exam Syllabus & Pattern Downloads 2026'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {lang === 'hi'
              ? 'सभी प्रमुख केंद्रीय, राज्य, बैंकिंग, शिक्षण और संविदा परीक्षाओं के विस्तृत विषय-वार (Subject-wise) सिलेबस और अंक योजना (Marking Scheme) डाउनलोड करें।'
              : 'Download detailed subject-wise syllabus, marking schemes, and exam pattern blueprints for all major Central, State, Banking, Teaching, and Samvida examinations.'}
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white dark:bg-[#0d1626] p-4 rounded-xl border border-slate-200 dark:border-[#1c2a44] space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={lang === 'hi' ? 'परीक्षा या विषय (जैसे: Math, GS) खोजें...' : 'Search exam name or subject (e.g. Math, GS)...'}
            className="w-full pl-9 pr-4 py-2.5 rounded-lg bg-slate-50 dark:bg-[#121e33] border border-slate-200 dark:border-[#223554] text-xs sm:text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500"
          />
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-[#121e33] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Syllabus Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredSyllabus.map((item) => (
          <div
            key={item.id}
            className="bg-white dark:bg-[#0d1626] rounded-xl p-5 border border-slate-200 dark:border-[#1c2a44] shadow-xs hover:border-emerald-500/50 transition-all flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  {item.category}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  {item.duration}
                </span>
              </div>

              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {lang === 'hi' ? item.examNameHi : item.examNameEn}
              </h2>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {lang === 'hi' ? `कुल अंक: ${item.totalMarks}` : `Total Marks: ${item.totalMarks}`}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {item.subjects.map((sub, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-[#15233c] text-slate-700 dark:text-slate-300"
                    >
                      <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                      <span>{sub}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-[#16243b]">
              <span className="text-xs font-medium text-slate-500">
                {lang === 'hi' ? 'आधिकारिक पाठ्यक्रम पीडीएफ' : 'Official Syllabus PDF'}
              </span>
              <a
                href={item.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{lang === 'hi' ? 'सिलेबस डाउनलोड करें' : 'Download PDF'}</span>
              </a>
              <FormFillButton
                lang={lang}
                name={lang === 'hi' ? item.examNameHi : item.examNameEn}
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
