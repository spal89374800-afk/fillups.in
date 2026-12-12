import type { SamvidaJob } from '../types/job';

// Search-result copy is written for the "impressions but no clicks" pages: the
// post count and last date sit at the start of the title so the useful part is
// visible even when Google truncates a long recruiting name. Nothing here
// invents data; every value comes from the same job record shown on the page.

function clean(value: string | undefined): string {
  return (value || '').replace(/\s+/g, ' ').trim();
}

function clip(value: string, max: number): string {
  if (value.length <= max) return value;
  const cut = value.slice(0, max + 1);
  const space = cut.lastIndexOf(' ');
  const head = (space > max * 0.55 ? cut.slice(0, space) : value.slice(0, max))
    .replace(/[\s,;:|/–-]+$/g, '');
  return `${head}…`;
}

function shortJobName(job: SamvidaJob): string {
  let title = clean(job.titleEn);
  title = title.replace(/^[A-Za-z0-9&.()\- ]{1,24}:\s*/, '');
  title = title.replace(/\((?:[^)]*(?:notice|extended|corrigendum|advt|adv\.?|addendum)[^)]*)\)/gi, '');
  title = title.replace(/\b(?:online\s+)?recruitment\b/gi, '');
  title = title.replace(/\b(?:date extended notice|extended notice|corrigendum|addendum)\b/gi, '');
  title = title.replace(/\s*[-–|]\s*$/g, '');
  return clip(title.replace(/\s+/g, ' ').trim(), 40);
}

function hasValue(value: string): boolean {
  return Boolean(value) && !/^(?:n\/?a|not mentioned|0)$/i.test(value);
}

export function buildJobSeoTitle(job: SamvidaJob): string {
  const department = clean(job.departmentShort) || clean(job.state);
  const name = shortJobName(job);
  const posts = clean(job.totalVacancies);
  const lastDate = clean(job.dates?.lastDate);

  if (hasValue(posts) && lastDate) {
    return clip(`${posts}, Last Date ${lastDate} – ${department} ${name}`, 72);
  }
  if (hasValue(posts)) {
    return clip(`${posts} – ${department} ${name} | Apply Online`, 72);
  }
  if (lastDate) {
    return clip(`${department} ${name} – Last Date ${lastDate} | Apply Online`, 72);
  }
  return clip(`${department} ${name} | Apply Online`, 72);
}

export function buildJobSeoDescription(job: SamvidaJob): string {
  const posts = clean(job.totalVacancies);
  const lastDate = clean(job.dates?.lastDate);
  const qualification = clean(job.qualificationSummary);
  const fee = clean(job.fees?.summary);
  const parts = [
    hasValue(posts) && lastDate ? `${posts} | Last date: ${lastDate}.` : lastDate ? `Last date: ${lastDate}.` : '',
    `${clean(job.titleEn)}.`,
    qualification ? `Eligibility: ${qualification}.` : '',
    fee ? `Fee: ${fee}.` : '',
    'Official notification & direct apply link on fillupo.'
  ].filter(Boolean);
  return clip(parts.join(' '), 160);
}
