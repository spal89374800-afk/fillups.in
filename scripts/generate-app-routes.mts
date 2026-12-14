// Static hosts (Render / Cloudflare) serve files directly. The original
// fillupo app uses clean client-side URLs, so each public URL needs a real
// index.html next to it; otherwise a refresh or a shared link returns 404.
//
// This script copies the built dist/index.html into every route the ported app
// understands. It runs after `vite build` and before `frontend/sync-dist.mjs`.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { INITIAL_SAMVIDA_JOBS } from '../frontend/original/data/samvidaJobs.ts';
import { QUALIFICATION_LEVELS, getJobDistricts, getJobQualifications } from '../frontend/original/utils/jobHelpers.ts';
import { slugifyText } from '../frontend/original/utils/seoManager.ts';
import { buildJobSeoDescription, buildJobSeoTitle } from '../frontend/original/utils/seoText.ts';
import { STATES_AND_UTS } from '../shared/states.mjs';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(scriptDir, '..');
const distDir = path.join(rootDir, 'dist');
const indexHtml = path.join(distDir, 'index.html');

if (!fs.existsSync(indexHtml)) {
  console.error('[app-routes] dist/index.html missing — run vite build first.');
  process.exit(1);
}

const indexTemplate = fs.readFileSync(indexHtml, 'utf8');

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeAttr(value: string): string {
  return escapeHtml(value).replace(/"/g, '&quot;');
}

function setMeta(html: string, pattern: RegExp, value: string): string {
  if (!pattern.test(html)) return html;
  return html.replace(pattern, (match, before: string, after: string) => `${before}${value}${after}`);
}

// Every static shell gets its own title/description/canonical. Without this
// every shared job link carried the generic home-page title in the raw HTML,
// so Google showed an identical snippet and searchers had little reason to
// click. The JS app corrects the same tags after boot; this is the copy a
// crawler sees first.
const LISTING_SEO: Record<string, { title: string; description: string }> = {
  '/updates': {
    title: 'All Updates 2026 – Samvida Jobs, Result, Admit Card, Admission & Scholarship | fillupo',
    description: 'Every live update in one place: Samvida and permanent jobs, results, admit cards, answer keys, admission and scholarship forms with official links.'
  },
  '/samvida-jobs': {
    title: 'Samvida Jobs 2026 – All India Contractual Vacancies, Last Date & Apply Online | fillupo',
    description: 'Latest All-India Samvida jobs with post count, start date, last date, fee, official PDF and direct apply online link. Updated from official sources.'
  },
  '/permanent-jobs': {
    title: 'Permanent Govt Jobs 2026 – SSC, UPSC, RRB, Bank, Defence & State | Apply Online | fillupo',
    description: 'Permanent government vacancies from SSC, RRB, UPSC, IBPS, SBI, Defence, India Post and all states/UTs with direct official apply and OTR links.'
  },
  '/admissions': {
    title: 'Admission 2026–27 – CUET, NEET, JEE, CAT, CLAT, B.Ed & ITI | Apply Online | fillupo',
    description: 'Direct official registration links, eligibility, form dates, fee and syllabus for CUET, NEET, JEE, CAT, CLAT, B.Ed, Polytechnic, ITI and more.'
  },
  '/scholarships': {
    title: 'Scholarship 2026–27 – NSP, State, AICTE, UGC & CSR | Apply Online | fillupo',
    description: 'All-India scholarship schemes with eligibility, income limit, amount, last date and direct official apply link for central, state and private programmes.'
  },
  '/admit-card': {
    title: 'Admit Card 2026 – Download Samvida & Permanent Exam Call Letter | fillupo',
    description: 'Download Samvida, SSC, UPSSSC, UPPSC, Police, RRB, UPSC, IBPS and NTA admit cards from official roll-number login portals. Check exam date too.'
  },
  '/results-merit': {
    title: 'Result 2026 – Samvida Merit List, Cut Off, DV & Call Letter | fillupo',
    description: 'Check UP NHM, KGMU, SGPGIMS, Sewayojan, ESIC, BECIL and state merit lists, cut-off marks, document verification dates and walk-in schedules.'
  },
  '/answer-keys': {
    title: 'Answer Key 2026 – Provisional, Final & Objection Date | fillupo',
    description: 'Download provisional and final answer keys and response sheets. Check the objection window, last date and official exam portal link.'
  },
  '/syllabus': {
    title: 'Syllabus 2026 – UPSC, SSC, RRB, Bank, State PSC & Samvida PDF | fillupo',
    description: 'Exam-wise subject syllabus, marking scheme and pattern PDFs for UPSC, SSC CGL, RRB NTPC, banking, state PSC and Samvida recruitment exams.'
  },
  '/portal': {
    title: 'Jan Seva Portal – Online Form, Certificate & Government Services | fillupo',
    description: 'Citizen portal for online form filling, income/caste/domicile certificates and government services with verified Jan Seva operators and form experts.'
  },
  '/seo-hub': {
    title: 'Live Government Job Updates & Official Source Tracker | fillupo',
    description: 'Auto-updating Samvida and Sarkari job feed with source checks, deadline tracking and official PDF links across India.'
  }
};

const jobBySlug = new Map(INITIAL_SAMVIDA_JOBS.filter(job => job.slug).map(job => [job.slug, job]));

function stateSeo(stateSlug: string) {
  const stateJob = INITIAL_SAMVIDA_JOBS.find(job => slugifyText(job.state) === stateSlug);
  if (!stateJob) return null;
  const count = INITIAL_SAMVIDA_JOBS.filter(job => job.state === stateJob.state).length;
  return {
    title: `${stateJob.state} Samvida Jobs 2026 – ${count} Vacancies, Last Date & Apply | fillupo`,
    description: `Latest ${stateJob.state} Samvida jobs with post count, start date, last date, fee, official PDF and direct apply online link.`
  };
}

function qualificationSeo(qualificationSlug: string) {
  const qualification = QUALIFICATION_LEVELS.find(level => slugifyText(level) === qualificationSlug);
  if (!qualification) return null;
  const count = INITIAL_SAMVIDA_JOBS.filter(job => getJobQualifications(job).includes(qualification)).length;
  return {
    title: `${qualification} Samvida Jobs 2026 – ${count} Vacancies, Apply Online | fillupo`,
    description: `Apply for ${count} verified ${qualification} Samvida jobs across India. Check last date, salary, fee and direct official apply link.`
  };
}

function districtSeo(districtSlug: string) {
  const districtJob = INITIAL_SAMVIDA_JOBS.find(job => getJobDistricts(job).some(district => slugifyText(district) === districtSlug));
  if (!districtJob) return null;
  const district = getJobDistricts(districtJob).find(name => slugifyText(name) === districtSlug) || districtSlug;
  const count = INITIAL_SAMVIDA_JOBS.filter(job => getJobDistricts(job).includes(district)).length;
  return {
    title: `${district} Samvida Jobs 2026 – ${count} Vacancies, Apply Online | fillupo`,
    description: `Latest ${district} district Samvida jobs across hospitals, NHM, collectorate, IT and panchayat with last date and direct apply link.`
  };
}

function shellFor(route: string): string {
  let seo: { title: string; description: string } | undefined = LISTING_SEO[route];
  if (!seo) {
    const jobSlug = route.match(/^\/samvida-jobs\/([^/]+)$/)?.[1];
    const job = jobSlug ? jobBySlug.get(jobSlug) : undefined;
    if (job) {
      seo = { title: `${buildJobSeoTitle(job)} | fillupo`, description: buildJobSeoDescription(job) };
    }
  }
  if (!seo && route.startsWith('/state/')) {
    seo = stateSeo(route.slice('/state/'.length)) || undefined;
  }
  if (!seo && route.startsWith('/qualification/')) {
    seo = qualificationSeo(route.slice('/qualification/'.length)) || undefined;
  }
  if (!seo && route.startsWith('/district/')) {
    seo = districtSeo(route.slice('/district/'.length)) || undefined;
  }
  if (!seo) return indexTemplate;

  const canonical = `https://fillupo.in${route}`;
  let html = indexTemplate;
  html = setMeta(html, /(<title>)[\s\S]*?(<\/title>)/, escapeHtml(seo.title));
  html = setMeta(html, /(<meta name="description" content=")[^"]*(")/, escapeAttr(seo.description));
  html = setMeta(html, /(<link rel="canonical" href=")[^"]*(")/, canonical);
  html = setMeta(html, /(<meta property="og:title" content=")[^"]*(")/, escapeAttr(seo.title));
  html = setMeta(html, /(<meta property="og:description" content=")[^"]*(")/, escapeAttr(seo.description));
  html = setMeta(html, /(<meta property="og:url" content=")[^"]*(")/, canonical);
  html = setMeta(html, /(<meta name="twitter:title" content=")[^"]*(")/, escapeAttr(seo.title));
  html = setMeta(html, /(<meta name="twitter:description" content=")[^"]*(")/, escapeAttr(seo.description));
  return html;
}

const routes = new Set<string>([
  '/updates',
  '/samvida-jobs',
  '/permanent-jobs',
  '/admissions',
  '/scholarships',
  '/admit-card',
  '/results-merit',
  '/answer-keys',
  '/syllabus',
  '/portal',
  '/seo-hub',
]);

for (const job of INITIAL_SAMVIDA_JOBS) {
  if (job.slug) routes.add(`/samvida-jobs/${job.slug}`);
  if (job.state) routes.add(`/state/${slugifyText(job.state)}`);
  for (const district of getJobDistricts(job)) {
    routes.add(`/district/${slugifyText(district)}`);
  }
}

// State-wise landing routes for every state/UT, even when the curated catalog
// has no entry yet, so every state link resolves on a refresh/share.
for (const state of STATES_AND_UTS) {
  routes.add(`/state/${slugifyText(state)}`);
}

for (const qualification of QUALIFICATION_LEVELS) {
  routes.add(`/qualification/${slugifyText(qualification)}`);
}

let written = 0;
for (const route of routes) {
  const clean = route.replace(/^\/+|\/+$/g, '');
  if (!clean) continue;
  const dir = path.join(distDir, ...clean.split('/'));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), shellFor(route));
  written += 1;
}

console.log(`[app-routes] wrote ${written} static route shells for the original app.`);

// Live vacancies arrive from the feed after the build, so their detail URLs
// cannot be pre-generated. A 404 shell lets static hosts boot the app for those
// shared links instead of showing a bare "Not Found" page.
fs.copyFileSync(indexHtml, path.join(distDir, '404.html'));

// Include the new client routes in the deployed sitemap (public sitemap is
// regenerated on every build, so appending here never duplicates entries).
const sitemapPath = path.join(distDir, 'sitemap.xml');
if (fs.existsSync(sitemapPath)) {
  const sitemap = fs.readFileSync(sitemapPath, 'utf8');
  const additions: string[] = [];
  for (const route of routes) {
    const loc = `https://fillupo.in${route}`;
    if (!sitemap.includes(`<loc>${loc}</loc>`) && !sitemap.includes(`<loc>${loc}/</loc>`)) {
      additions.push(`  <url><loc>${loc}</loc><changefreq>daily</changefreq><priority>0.8</priority></url>`);
    }
  }
  if (additions.length > 0 && sitemap.includes('</urlset>')) {
    fs.writeFileSync(sitemapPath, sitemap.replace('</urlset>', `${additions.join('\n')}\n</urlset>`));
    console.log(`[app-routes] added ${additions.length} URLs to sitemap.xml.`);
  }
}
