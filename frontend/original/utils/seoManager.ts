import type { SamvidaJob } from '../types/job';

export function buildJobPath(slug: string): string {
  return `/samvida-jobs/${slug}`;
}

export function slugifyText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

export function buildQualificationPath(qualification: string): string {
  return `/qualification/${slugifyText(qualification)}`;
}

export function buildDistrictPath(district: string): string {
  return `/district/${slugifyText(district)}`;
}

export function buildJobPostingJsonLd(job: SamvidaJob, origin: string) {
  const url = `${origin}${buildJobPath(job.slug)}`;
  const validThrough = job.dates.isoDeadline ? `${job.dates.isoDeadline}T23:59:59+05:30` : undefined;

  const jobPosting = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job.titleEn,
    description: `${job.shortSummaryEn} Total Vacancies: ${job.totalVacancies}. Qualification: ${job.qualificationSummary}. Application Start: ${job.dates.startDate}. Last Date: ${job.dates.lastDate}. Application Fee: ${job.fees.summary}. Official Website: ${job.officialWebsiteUrl}`,
    identifier: {
      '@type': 'PropertyValue',
      name: job.departmentShort,
      value: job.id,
    },
    datePosted: new Date().toISOString().split('T')[0],
    ...(validThrough ? { validThrough } : {}),
    employmentType: 'CONTRACTOR',
    hiringOrganization: {
      '@type': 'Organization',
      name: job.department,
      sameAs: job.officialWebsiteUrl,
    },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressRegion: job.state,
        addressCountry: 'IN',
      },
    },
    directApply: job.applyMode === 'Online',
    url,
    qualifications: job.qualificationSummary,
    industry: job.sector,
  };

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'fillupo Home', item: `${origin}/` },
      { '@type': 'ListItem', position: 2, name: `${job.state} Samvida Jobs`, item: `${origin}/state/${slugifyText(job.state)}` },
      { '@type': 'ListItem', position: 3, name: job.titleEn, item: url },
    ],
  };

  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `What is the last date to apply for ${job.titleEn}?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `The application start date is ${job.dates.startDate} and the last date to apply is ${job.dates.lastDate}.`,
        },
      },
      {
        '@type': 'Question',
        name: `How many vacancies and what is the application fee for ${job.departmentShort} Samvida Bharti?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Total vacancies: ${job.totalVacancies}. Application fee: ${job.fees.summary} (Gen/OBC: ${job.fees.generalObc}, SC/ST/PwD: ${job.fees.scStPwd}).`,
        },
      },
      {
        '@type': 'Question',
        name: `How can I apply online and download the official PDF?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Eligible candidates can apply directly through the official portal (${job.applyOnlineUrl}) and read the full notice on ${job.officialWebsiteUrl}.`,
        },
      },
    ],
  };

  return [jobPosting, breadcrumb, faq];
}

export function buildListingJsonLd(jobs: SamvidaJob[], origin: string, stateName?: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: stateName && stateName !== 'All'
      ? `${stateName} Samvida & Contractual Government Jobs 2026`
      : 'All India Samvida & Contractual Government Jobs 2026',
    numberOfItems: jobs.length,
    itemListElement: jobs.slice(0, 50).map((job, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: `${origin}${buildJobPath(job.slug)}`,
      name: job.titleEn,
    })),
  };
}

function upsertMeta(selector: string, attrName: 'name' | 'property', attrVal: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrVal);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function applyDynamicSeoHead(params: {
  title: string;
  description: string;
  path: string;
  jsonLd: unknown;
}) {
  const origin = window.location.origin;
  const fullUrl = `${origin}${params.path}`;

  document.title = params.title;
  upsertMeta('meta[name="description"]', 'name', 'description', params.description);
  upsertMeta('meta[property="og:title"]', 'property', 'og:title', params.title);
  upsertMeta('meta[property="og:description"]', 'property', 'og:description', params.description);
  upsertMeta('meta[property="og:url"]', 'property', 'og:url', fullUrl);
  upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', params.title);
  upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', params.description);
  upsertCanonical(fullUrl);

  let script = document.getElementById('dynamic-seo-jsonld') as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = 'dynamic-seo-jsonld';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(params.jsonLd);
}
