// Single place for the Worker URL. Empty string = same origin (local dev goes through the vite proxy).
// Deployed Cloudflare Worker (worker/wrangler.toml); set VITE_SERVER_URL to override.
const REMOTE_SERVER = 'https://math-monsters-api.sv-th.workers.dev';

export function isLocalHostname(): boolean {
  if (typeof window === 'undefined') return false;
  const h = window.location.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  return (
    h === 'localhost' ||
    h === '::1' ||
    h.startsWith('127.') ||
    h.startsWith('192.168.') ||
    h.startsWith('10.') ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(h) ||
    h.endsWith('.local')
  );
}

export function serverBase(): string {
  const explicit = (import.meta.env.VITE_SERVER_URL || '').trim().replace(/\/+$/, '');
  if (explicit) return explicit;
  return import.meta.env.DEV || isLocalHostname() ? '' : REMOTE_SERVER;
}
