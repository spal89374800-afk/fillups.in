import React, { useState } from 'react';
import { Menu, X, RefreshCw } from 'lucide-react';
import type { LanguageMode } from '../types/job';
import { isLocalhostAdmin } from '../utils/adminEnv';

export type ActiveTab = 'jobs' | 'permanent' | 'admissions' | 'scholarships' | 'admit-card' | 'results' | 'answer-keys' | 'syllabus' | 'seo';

interface HeaderProps {
  activeTab: ActiveTab;
  onNavigate: (tab: ActiveTab) => void;
  lang: LanguageMode;
}

export function Header({ activeTab, onNavigate, lang }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const showLocalSync = isLocalhostAdmin();

  const navItems: { id: ActiveTab; labelEn: string; labelHi: string; href: string }[] = [
    { id: 'jobs', labelEn: 'Samvida', labelHi: 'संविदा', href: '/samvida-jobs' },
    { id: 'permanent', labelEn: 'Permanent', labelHi: 'परमानेंट', href: '/permanent-jobs' },
    { id: 'admissions', labelEn: 'Admission', labelHi: 'एडमिशन', href: '/admissions' },
    { id: 'scholarships', labelEn: 'Scholarships', labelHi: 'छात्रवृत्ति', href: '/scholarships' },
    { id: 'admit-card', labelEn: 'Admit Card', labelHi: 'एडमिट कार्ड', href: '/admit-card' },
    { id: 'results', labelEn: 'Results', labelHi: 'रिजल्ट', href: '/results-merit' },
    { id: 'answer-keys', labelEn: 'Answer Keys', labelHi: 'उत्तर कुंजी', href: '/answer-keys' },
    { id: 'syllabus', labelEn: 'Syllabus', labelHi: 'सिलेबस', href: '/syllabus' },
  ];

  const handleNav = (tab: ActiveTab) => {
    onNavigate(tab);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-[#18243b] bg-white/95 dark:bg-[#060b16]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3 sm:gap-6 md:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="/samvida-jobs"
          onClick={(e) => {
            e.preventDefault();
            handleNav('jobs');
          }}
          className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-500 rounded-md"
        >
          <svg
            width="26"
            height="26"
            viewBox="0 0 32 32"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="32" height="32" rx="8" className="fill-[#0e1b33] dark:fill-[#112240]" />
            <path d="M9 8H23V12.5H13.5V15H20.5V19H13.5V24.5H9V8Z" fill="#22D3EE" />
            <path d="M18 17L25 21L18 25V17Z" fill="#F59E0B" />
          </svg>
          <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            fillupo
          </span>
        </a>

        {/* Zone 2: Single-line Crawl-friendly Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-2 lg:gap-3.5 text-xs lg:text-[13px] font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.id);
                }}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  isActive
                    ? 'border-cyan-500 text-cyan-700 dark:text-cyan-300 font-semibold'
                    : 'border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {lang === 'hi' ? item.labelHi : item.labelEn}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Localhost-only Sync Action + Mobile Menu Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          {showLocalSync && (
            <button
              type="button"
              onClick={() => handleNav('seo')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
            >
              <RefreshCw className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>{lang === 'hi' ? 'लाइव सिंक (Local)' : 'Sync Live (Local)'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            className="md:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 dark:border-[#18243b] bg-white dark:bg-[#08101e] px-4 py-3">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav(item.id);
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-cyan-50 dark:bg-cyan-950/50 text-cyan-700 dark:text-cyan-300 font-semibold'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                  }`}
                >
                  {lang === 'hi' ? item.labelHi : item.labelEn}
                </a>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
