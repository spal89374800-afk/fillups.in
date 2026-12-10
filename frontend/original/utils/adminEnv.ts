/**
 * Returns true only when the app is opened on localhost / 127.0.0.1.
 * Used to keep manual Sync controls strictly private to the site owner on localhost,
 * while public visitors on the live domain get a clean UI backed by automatic 3-hour server sync.
 */
export function isLocalhostAdmin(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]';
}
