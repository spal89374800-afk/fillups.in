/**
 * Post-build generator for the 9 dedicated tool landing pages.
 *
 * Vite builds a single-page app. This script clones the built `dist/index.html`
 * into `dist/tools/<slug>/index.html` (and Hindi variants) with unique SEO
 * metadata, JSON-LD and a crawlable content shell. The React app replaces the
 * shell as soon as it mounts, so visitors land directly inside the tool.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const SITE = 'https://fillupo.in';
const LOGO = `${SITE}/apple-touch-icon.png`;
const OG_IMAGE = `${SITE}/og-image-2026.png`;

const toolPages = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'frontend', 'toolPages.json'), 'utf8')
);

if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  console.error('[tools] dist/index.html not found — skipping tool page generation');
  process.exit(0);
}

const baseHtml = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function json(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

function stripHeadSeo(html) {
  return html
    .replace(/<title>[\s\S]*?<\/title>\s*/i, '')
    .replace(/<meta[^>]+name="description"[^>]*>\s*/gi, '')
    .replace(/<meta[^>]+name="robots"[^>]*>\s*/gi, '')
    .replace(/<link[^>]+rel="canonical"[^>]*>\s*/gi, '')
    .replace(/<meta[^>]+property="og:[^"]+"[^>]*>\s*/gi, '')
    .replace(/<meta[^>]+name="twitter:[^"]+"[^>]*>\s*/gi, '')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\s*/gi, '');
}

function toolHead(tool, hi) {
  const name = hi ? tool.nameHi : tool.name;
  const title = hi ? `${tool.h1Hi} | fillupo.in` : tool.metaTitle;
  const description = hi ? tool.introHi : tool.metaDescription;
  const canonical = `${SITE}${hi ? '/hi' : ''}/tools/${tool.slug}/`;
  const enUrl = `${SITE}/tools/${tool.slug}`;
  const hiUrl = `${SITE}/hi/tools/${tool.slug}`;
  const steps = tool.steps.map(step => (hi ? step.hi : step.en));
  const faqs = tool.faqs.map(faq => ({
    '@type': 'Question',
    name: hi ? faq.qHi : faq.q,
    acceptedAnswer: { '@type': 'Answer', text: hi ? faq.aHi : faq.a }
  }));

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE}/#organization`,
        name: 'fillupo.in',
        alternateName: 'Fillupo',
        url: `${SITE}/`,
        logo: LOGO,
        image: OG_IMAGE
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE}/#website`,
        url: `${SITE}/`,
        name: 'fillupo.in',
        publisher: { '@id': `${SITE}/#organization` },
        inLanguage: hi ? 'hi-IN' : 'en-IN'
      },
      {
        '@type': 'WebApplication',
        name,
        url: canonical,
        description,
        applicationCategory: 'MultimediaApplication',
        applicationSubCategory: hi ? 'फोटो और PDF टूल' : 'Photo and PDF tool',
        operatingSystem: 'Any',
        browserRequirements: 'Requires JavaScript',
        isAccessibleForFree: true,
        inLanguage: hi ? 'hi-IN' : 'en-IN',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
        featureList: tool.keywords,
        provider: { '@id': `${SITE}/#organization` }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: hi ? 'होम' : 'Home',
            item: `${SITE}/`
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: hi ? 'फोटो और PDF टूल्स' : 'Photo & PDF Tools',
            item: `${SITE}/#photo-pdf-tools`
          },
          {
            '@type': 'ListItem',
            position: 3,
            name,
            item: canonical
          }
        ]
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs
      }
    ]
  };

  return `
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="${esc(canonical)}" />
    <link rel="alternate" hreflang="en-IN" href="${esc(enUrl)}" />
    <link rel="alternate" hreflang="hi-IN" href="${esc(hiUrl)}" />
    <link rel="alternate" hreflang="x-default" href="${esc(enUrl)}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="fillupo.in" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:url" content="${esc(canonical)}" />
    <meta property="og:image" content="${OG_IMAGE}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${esc(title)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(description)}" />
    <meta name="twitter:image" content="${OG_IMAGE}" />
    <script type="application/ld+json">${json(schema)}</script>
    <style>
      .tool-seo-shell{max-width:960px;margin:0 auto;padding:0 18px 56px;color:#e2e8f0;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;line-height:1.65}
      .tool-seo-shell *{box-sizing:border-box}
      .tool-seo-header{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;padding:16px 0;border-bottom:1px solid rgba(148,163,184,.18)}
      .tool-seo-brand{display:inline-flex;align-items:center;gap:10px;color:#fff;text-decoration:none;font-size:20px;font-weight:900;letter-spacing:-.02em}
      .tool-seo-brand img{width:38px;height:38px;border-radius:12px}
      .tool-seo-brand .brand-i{position:relative;display:inline-block}
      .tool-seo-brand .brand-i:after{content:'';position:absolute;top:.08em;left:50%;width:.18em;height:.18em;transform:translateX(-50%);border-radius:50%;background:#f58220}
      .tool-seo-brand small{color:#64748b;font-weight:800}
      .tool-seo-nav{display:flex;flex-wrap:wrap;gap:14px;font-size:13px;font-weight:700}
      .tool-seo-nav a{color:#94a3b8;text-decoration:none}
      .tool-seo-nav a:hover{color:#f0abfc}
      .tool-seo-crumb{display:flex;flex-wrap:wrap;gap:8px;padding:20px 0 0;font-size:12px;color:#64748b}
      .tool-seo-crumb a{color:#64748b;text-decoration:none}
      .tool-seo-crumb a:hover{color:#f0abfc}
      .tool-seo-shell h1{margin:14px 0 0;color:#fff;font-size:34px;line-height:1.12;letter-spacing:-.03em}
      .tool-seo-shell h2{margin:30px 0 10px;color:#fff;font-size:21px;letter-spacing:-.01em}
      .tool-seo-lead{margin:12px 0 0;color:#94a3b8;font-size:15px}
      .tool-seo-badges{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
      .tool-seo-badges span{display:inline-flex;align-items:center;gap:6px;border:1px solid rgba(217,70,239,.3);background:rgba(217,70,239,.1);color:#f5d0fe;border-radius:999px;padding:5px 10px;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:.05em}
      .tool-seo-steps{display:grid;gap:8px;margin:12px 0 0;padding:0;list-style:none}
      .tool-seo-steps li{display:flex;gap:12px;align-items:flex-start;border:1px solid rgba(148,163,184,.16);background:rgba(15,23,42,.6);border-radius:16px;padding:12px 14px;font-size:14px;color:#cbd5e1}
      .tool-seo-steps b{display:inline-flex;align-items:center;justify-content:center;flex:0 0 26px;height:26px;border-radius:8px;border:1px solid rgba(217,70,239,.3);background:rgba(217,70,239,.1);color:#f5d0fe;font-size:11px}
      .tool-seo-faq{display:grid;gap:8px;margin-top:12px}
      .tool-seo-faq details{border:1px solid rgba(148,163,184,.16);border-radius:16px;background:rgba(15,23,42,.6);padding:0 14px}
      .tool-seo-faq summary{cursor:pointer;padding:12px 0;color:#fff;font-size:14px;font-weight:800}
      .tool-seo-faq p{margin:0 0 12px;color:#94a3b8;font-size:13px}
      .tool-seo-related{display:grid;gap:8px;margin-top:12px}
      .tool-seo-related a{display:block;border:1px solid rgba(148,163,184,.16);border-radius:16px;background:rgba(15,23,42,.6);padding:12px 14px;text-decoration:none}
      .tool-seo-related a:hover{border-color:rgba(217,70,239,.45)}
      .tool-seo-related strong{display:block;color:#fff;font-size:13px}
      .tool-seo-related span{display:block;margin-top:3px;color:#94a3b8;font-size:12px}
      .tool-seo-noscript{margin-top:18px;border:1px solid rgba(251,191,36,.3);background:rgba(251,191,36,.08);color:#fde68a;border-radius:14px;padding:12px 14px;font-size:13px}
      .tool-seo-uses{display:grid;gap:8px;margin:12px 0 0;padding:0;list-style:none}
      .tool-seo-uses li{display:flex;gap:10px;align-items:flex-start;border:1px solid rgba(148,163,184,.16);background:rgba(15,23,42,.6);border-radius:16px;padding:11px 14px;font-size:14px;color:#cbd5e1}
      .tool-seo-uses b{color:#34d399;font-weight:900}
      .tool-seo-sizes{margin-top:12px;overflow-x:auto;border:1px solid rgba(148,163,184,.16);border-radius:16px}
      .tool-seo-sizes table{width:100%;min-width:420px;border-collapse:collapse;font-size:13px}
      .tool-seo-sizes th,.tool-seo-sizes td{text-align:left;padding:10px 14px;border-bottom:1px solid rgba(148,163,184,.12)}
      .tool-seo-sizes th{color:#f5d0fe;font-size:11px;text-transform:uppercase;letter-spacing:.05em;background:rgba(217,70,239,.08)}
      .tool-seo-sizes td{color:#cbd5e1}
      .tool-seo-sizes tr:last-child td{border-bottom:0}
      .tool-seo-note{margin:10px 0 0;color:#64748b;font-size:12px}
      @media(min-width:640px){.tool-seo-shell h1{font-size:44px}.tool-seo-steps{grid-template-columns:1fr 1fr}.tool-seo-uses{grid-template-columns:1fr 1fr}.tool-seo-related{grid-template-columns:1fr 1fr 1fr}.tool-seo-faq{grid-template-columns:1fr 1fr}}
    </style>`;
}

function toolShell(tool, hi) {
  const tr = (en, itemHi) => (hi ? itemHi : en);
  const name = hi ? tool.nameHi : tool.name;
  const intro = hi ? tool.introHi : tool.intro;
  const steps = tool.steps.map(step => (hi ? step.hi : step.en));
  const faqs = tool.faqs.map(faq => ({
    q: hi ? faq.qHi : faq.q,
    a: hi ? faq.aHi : faq.a
  }));
  const uses = (tool.uses || []).map(item => (hi ? item.hi : item.en));
  const presets = tool.sizePresets || [];
  const related = tool.related
    .map(slug => toolPages.find(entry => entry.slug === slug))
    .filter(Boolean);

  return `
<div class="tool-seo-shell">
  <header class="tool-seo-header">
    <a class="tool-seo-brand" href="/" aria-label="fillupo.in home">
      <img src="/icon-512.png" alt="fillupo.in logo" width="38" height="38" />
      <span class="brand-wordmark"><span class="brand-i" aria-hidden="true">&#305;</span>llupo<small>.in</small></span>
    </a>
    <nav class="tool-seo-nav" aria-label="Main navigation">
      <a href="/">${tr('Home', 'होम')}</a>
      <a href="/#photo-pdf-tools">${tr('All tools', 'सभी टूल्स')}</a>
    </nav>
  </header>
  <main>
    <nav class="tool-seo-crumb" aria-label="Breadcrumb">
      <a href="/">${tr('Home', 'होम')}</a><span aria-hidden="true">/</span>
      <a href="/#photo-pdf-tools">${tr('Photo & PDF Tools', 'फोटो और PDF टूल्स')}</a><span aria-hidden="true">/</span>
      <span>${esc(name)}</span>
    </nav>
    <h1>${esc(hi ? tool.h1Hi : tool.h1)}</h1>
    <p class="tool-seo-lead">${esc(intro)}</p>
    <div class="tool-seo-badges">
      <span>${tr('Free · No login', 'मुफ़्त · बिना लॉगिन')}</span>
      <span>${tr('No file upload', 'कोई फाइल अपलोड नहीं')}</span>
      <span>${tr('Works in your browser', 'आपके ब्राउज़र में चलता है')}</span>
    </div>
    <noscript><p class="tool-seo-noscript">${tr(
      'Please enable JavaScript to use this tool. Your files are processed only on your device.',
      'इस टूल का उपयोग करने के लिए कृपया JavaScript चालू करें। आपकी फाइलें सिर्फ आपके डिवाइस पर प्रोसेस होती हैं।'
    )}</p></noscript>
    <h2>${tr(`How to use ${name}`, `${tool.nameHi} कैसे इस्तेमाल करें`)}</h2>
    <ol class="tool-seo-steps">
      ${steps.map((step, index) => `<li><b>${index + 1}</b><span>${esc(step)}</span></li>`).join('\n      ')}
    </ol>
    <h2>${tr(`Why use fillupo.in ${name}`, `fillupo.in ${tool.nameHi} क्यों चुनें`)}</h2>
    <ul class="tool-seo-steps">
      <li><b>✓</b><span>${tr('Files stay on your device — nothing is uploaded to our server.', 'फाइलें आपके डिवाइस पर रहती हैं — हमारे सर्वर पर कुछ अपलोड नहीं होता।')}</span></li>
      <li><b>✓</b><span>${tr('No sign-up, no watermark and no hidden charge.', 'कोई साइन-अप, वॉटरमार्क या छिपा शुल्क नहीं।')}</span></li>
      <li><b>✓</b><span>${tr('Works on Android, iPhone, Windows, Mac and Chromebook browsers.', 'Android, iPhone, Windows, Mac और Chromebook ब्राउज़र पर चलता है।')}</span></li>
      <li><b>✓</b><span>${tr('Honest results: if a target cannot be reached, the real output is shown.', 'सच्चा नतीजा: टारगेट न मिले तो असली आउटपुट दिखाया जाता है।')}</span></li>
    </ul>
    ${uses.length ? `<h2>${tr('Popular uses & supported sizes', 'लोकप्रिय उपयोग और साइज़')}</h2>
    <ul class="tool-seo-uses">
      ${uses.map(item => `<li><b>✓</b><span>${esc(item)}</span></li>`).join('\n      ')}
    </ul>` : ''}
    ${presets.length ? `<div class="tool-seo-sizes">
      <table>
        <thead><tr><th>${tr('Use', 'उपयोग')}</th><th>${tr('Size / limit', 'साइज़ / सीमा')}</th></tr></thead>
        <tbody>
          ${presets.map(item => `<tr><td>${esc(hi ? item.labelHi : item.label)}</td><td>${esc(item.value)}</td></tr>`).join('\n          ')}
        </tbody>
      </table>
    </div>
    <p class="tool-seo-note">${tr('Exact requirements vary by form. Always confirm in the official notification.', 'हर फॉर्म की ज़रूरत अलग होती है। आधिकारिक नोटिफिकेशन में ज़रूर पुष्टि करें।')}</p>` : ''}
    <h2>${tr(`${name} FAQ`, `${tool.nameHi} FAQ`)}</h2>
    <div class="tool-seo-faq">
      ${faqs.map(faq => `<details><summary>${esc(faq.q)}</summary><p>${esc(faq.a)}</p></details>`).join('\n      ')}
    </div>
    <h2>${tr('Related free tools', 'जुड़े हुए फ्री टूल्स')}</h2>
    <div class="tool-seo-related">
      ${related.map(entry => `<a href="/tools/${entry.slug}"><strong>${esc(hi ? entry.nameHi : entry.name)}</strong><span>${esc(hi ? entry.introHi : entry.intro)}</span></a>`).join('\n      ')}
    </div>
  </main>
</div>`;
}

function buildPage(tool, hi) {
  let html = stripHeadSeo(baseHtml);
  html = html.replace('</head>', `${toolHead(tool, hi)}\n  </head>`);
  html = html.replace('<html lang="en"', `<html lang="${hi ? 'hi' : 'en'}"`);
  html = html.replace(
    '<div id="root"></div>',
    `<div id="root">${toolShell(tool, hi)}</div>`
  );
  return html;
}

for (const tool of toolPages) {
  const enFile = path.join(DIST, 'tools', tool.slug, 'index.html');
  const hiFile = path.join(DIST, 'hi', 'tools', tool.slug, 'index.html');
  fs.mkdirSync(path.dirname(enFile), { recursive: true });
  fs.mkdirSync(path.dirname(hiFile), { recursive: true });
  fs.writeFileSync(enFile, buildPage(tool, false), 'utf8');
  fs.writeFileSync(hiFile, buildPage(tool, true), 'utf8');
}

// Keep the built sitemap in sync even when the service catalog was unavailable.
const sitemapFile = path.join(DIST, 'sitemap.xml');
const toolUrls = toolPages.flatMap(tool => [
  `${SITE}/tools/${tool.slug}`,
  `${SITE}/hi/tools/${tool.slug}`
]);
let sitemap = fs.existsSync(sitemapFile)
  ? fs.readFileSync(sitemapFile, 'utf8')
  : '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n</urlset>\n';
const additions = toolUrls
  .filter(url => !sitemap.includes(`<loc>${url}</loc>`))
  .map(url => `  <url><loc>${url}</loc><changefreq>weekly</changefreq><priority>0.9</priority></url>`)
  .join('\n');
if (additions) {
  sitemap = sitemap.replace('</urlset>', `${additions}\n</urlset>`);
  fs.writeFileSync(sitemapFile, sitemap, 'utf8');
}

console.log(`[tools] generated ${toolPages.length * 2} tool landing pages + sitemap entries`);
