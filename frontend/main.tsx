import { createRoot } from 'react-dom/client';
import type { ToolId } from './components/tools/shared/types';
import type { PublicService } from './services/publicCatalogApi';
import toolPages from './toolPages.json';
import './index.css';

const root = createRoot(document.getElementById('root')!);
const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
const serviceMatch = pathname.match(/^\/(?:(en|hi)\/)?services\/([^/]+)$/);
const indexMatch = pathname.match(/^\/(?:(en|hi)\/)?services$/);
const toolMatch = pathname.match(/^\/(?:(en|hi)\/)?tools\/([a-z0-9-]+)$/);
const lang = serviceMatch?.[1] === 'hi' || indexMatch?.[1] === 'hi' ? 'hi' : 'en';
const toolSlug = toolMatch?.[2] as ToolId | undefined;
const isToolPage = Boolean(toolSlug && toolPages.some(entry => entry.slug === toolSlug));
const toolLang = toolMatch ? (toolMatch[1] === 'hi' ? 'hi' : 'en') : undefined;

if (isToolPage && toolSlug) {
  void import('./components/tools/ToolLandingPage.tsx').then(({ default: ToolLandingPage }) => {
    root.render(<ToolLandingPage slug={toolSlug} initialLanguage={toolLang} />);
  });
} else if (serviceMatch) {
  const slug = decodeURIComponent(serviceMatch[2]);
  const boot = (window as unknown as { __PUBLIC_SERVICE__?: PublicService }).__PUBLIC_SERVICE__;
  void import('./components/PublicServicePage.tsx').then(({ default: PublicServicePage }) => {
    root.render(
      <PublicServicePage
        slug={slug}
        lang={lang}
        initialService={boot && boot.slug === slug ? boot : null}
      />
    );
  });
} else if (indexMatch) {
  const boot = (window as unknown as { __PUBLIC_SERVICES__?: PublicService[] }).__PUBLIC_SERVICES__;
  void import('./components/PublicServicesIndexPage.tsx').then(({ default: PublicServicesIndexPage }) => {
    root.render(
      <PublicServicesIndexPage
        lang={lang}
        initialServices={Array.isArray(boot) && boot.length > 0 ? boot : null}
      />
    );
  });
} else if (pathname === '/' || pathname === '/portal') {
  // Lightweight home screen first; the full cyber-cafe app loads on interaction.
  void import('./components/HomeLandingRoot.tsx').then(({ default: HomeLandingRoot }) =>
    root.render(<HomeLandingRoot />)
  );
} else if (/^\/(?:en\/)?(?:updates|jobs)(?:\/|$)/.test(pathname)) {
  // Old embedded jobs/notice SEO URLs are gone — 404, no redirect.
  root.render(
    <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 24 }}>
      <div>
        <h1>404 — Page Not Found</h1>
        <p>This old jobs/updates page no longer exists.</p>
        <a href="/">Go to home</a>
      </div>
    </main>
  );
} else {
  // The downloaded fillupo.in Sarkari Jobs & Yojana portal now serves all
  // vacancy / sarkari / result / latest-update routes. The old embedded jobs
  // site has been removed.
  void Promise.all([
    import('./jobsPortal/jobsPortal.css'),
    import('./jobsPortal/src/App.tsx')
  ]).then(([, { default: JobsPortalApp }]) => {
    root.render(<JobsPortalApp />);
  });
}
