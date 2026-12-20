const publicPaths = new Set(['/', '/login', '/register', '/forgot-password', '/admin/login']);

export function safeReturnDestination(value) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return '/';
  let url;
  try { url = new URL(value, window.location.origin); } catch { return '/'; }
  if (url.origin !== window.location.origin || publicPaths.has(url.pathname) || url.pathname.startsWith('/admin')) return '/';
  return `${url.pathname}${url.search}${url.hash}`;
}

export function returnDestinationFrom(location) {
  const from = location.state?.from;
  const candidate = typeof from === 'string' ? from : from?.pathname ? `${from.pathname}${from.search || ''}${from.hash || ''}` : location.search.match(/[?&]returnTo=([^&]+)/)?.[1];
  if (!candidate) return '/';
  try { return safeReturnDestination(decodeURIComponent(candidate)); } catch { return safeReturnDestination(candidate); }
}
