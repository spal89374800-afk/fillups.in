import type React from 'react';
import { ArrowRight, ClipboardEdit } from 'lucide-react';
import type { LanguageMode } from '../types/job';

// Every public card/detail page can hand the visitor over to the Jan Seva
// form-filling desk. The intent is carried in the same query string the
// citizen portal already understands (`apply=1`), so the operator sees the
// exam/job name pre-filled and the citizen lands on the form-filling tab.
export function buildFormFillUrl(name: string, slug?: string): string {
  const params = new URLSearchParams({ apply: '1', name, scope: 'online_form' });
  if (slug) params.set('service', slug);
  return `/portal?${params.toString()}`;
}

interface FormFillButtonProps {
  lang: LanguageMode;
  name: string;
  slug?: string;
  className?: string;
  compact?: boolean;
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}

export function FormFillButton({
  lang,
  name,
  slug,
  className,
  compact = false,
  onClick,
}: FormFillButtonProps) {
  const label = lang === 'hi' ? 'फॉर्म ऑनलाइन भरवाएं' : 'Get Form Filled Online';
  const size = compact
    ? 'px-2.5 py-1.5 text-xs'
    : 'px-3.5 py-2 text-xs sm:text-sm';
  const icon = compact ? 'w-3.5 h-3.5' : 'w-4 h-4';

  return (
    <a
      href={buildFormFillUrl(name, slug)}
      onClick={onClick}
      title={label}
      aria-label={label}
      className={
        className ||
        `inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold transition-colors whitespace-nowrap ${size}`
      }
    >
      <ClipboardEdit className={`${icon} shrink-0`} />
      <span>{label}</span>
      <ArrowRight className={`${icon} shrink-0`} />
    </a>
  );
}
