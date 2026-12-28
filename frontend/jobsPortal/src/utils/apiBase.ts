// The portal UI is deployed as a static site (fillupo.in / the Render static
// host), while its JSON API lives on the Render web service. Relative `/api`
// calls therefore hit the static host and 404 there. On hosted domains send
// those calls to the API origin directly; local dev and a standalone backend
// deployment keep using same-origin `/api`.
const BACKEND_ORIGIN = 'https://fillups-in-hta5.onrender.com';

const SAME_ORIGIN_HOSTS = new Set(['localhost', '127.0.0.1', '::1', 'fillups-in-hta5.onrender.com']);

export function apiUrl(path: string): string {
  if (typeof window === 'undefined') return path;
  const host = window.location.hostname.toLowerCase();
  if (SAME_ORIGIN_HOSTS.has(host)) return path;
  return `${BACKEND_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;
}

/**
 * Retry transient Render cold-start / gateway failures before the UI shows
 * "Site is not loading right now". 4xx (except 429) and successful responses
 * are returned immediately.
 */
export async function fetchPortalWithRetry(url: string, retries = 2): Promise<Response> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (res.ok || attempt === retries || (res.status < 500 && res.status !== 429)) {
        return res;
      }
    } catch (error) {
      if (attempt === retries) throw error;
    } finally {
      clearTimeout(timer);
    }
    await new Promise(resolve => setTimeout(resolve, 800 * (attempt + 1)));
  }
  throw new Error('Portal request failed after retries');
}
