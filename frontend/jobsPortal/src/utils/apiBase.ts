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
