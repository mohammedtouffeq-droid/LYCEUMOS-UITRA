// Server-only environment names. Keep the original connection available for rollback.
export function backendOrigin() {
  const override = process.env.LYCEUM_BACKEND_URL_OVERRIDE?.trim();
  if (!override) return process.env.LYCEUM_BACKEND_URL;
  const url = new URL(override);
  if (url.protocol !== 'https:' || url.username || url.password ||
      url.pathname !== '/' || url.search || url.hash) {
    throw new Error('Invalid backend origin configuration.');
  }
  return url.origin;
}
