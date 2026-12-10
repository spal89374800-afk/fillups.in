import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import OriginalJobsApp from './original/App.tsx';
import PublicServicePage from './components/PublicServicePage.tsx';
import PublicServicesIndexPage from './components/PublicServicesIndexPage.tsx';
import ToolLandingPage from './components/tools/ToolLandingPage.tsx';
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
  root.render(<ToolLandingPage slug={toolSlug} initialLanguage={toolLang} />);
} else if (serviceMatch) {
  const slug = decodeURIComponent(serviceMatch[2]);
  const boot = (window as unknown as { __PUBLIC_SERVICE__?: PublicService }).__PUBLIC_SERVICE__;
  root.render(
    <PublicServicePage
      slug={slug}
      lang={lang}
      initialService={boot && boot.slug === slug ? boot : null}
    />
  );
} else if (indexMatch) {
  const boot = (window as unknown as { __PUBLIC_SERVICES__?: PublicService[] }).__PUBLIC_SERVICES__;
  root.render(
    <PublicServicesIndexPage
      lang={lang}
      initialServices={Array.isArray(boot) && boot.length > 0 ? boot : null}
    />
  );
} else if (pathname === '/' || pathname === '/portal') {
  // The full Jan Seva / cyber cafe portal stays on the home page. Its cards
  // open the ported fillupo export sections instead of the old notice pages.
  root.render(<App />);
} else {
  // The original exported fillupo app: Samvida home plus Permanent, Admission,
  // Scholarship, Admit Card, Results, Answer Key and Syllabus sections.
  root.render(
    <div className="fillupo-app">
      <OriginalJobsApp />
    </div>
  );
}
