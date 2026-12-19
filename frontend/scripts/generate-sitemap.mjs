import { unlink, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const base = process.env.VITE_SITE_URL?.trim().replace(/\/$/, '');
if (!base) {
  try { await unlink(resolve('public/sitemap.xml')); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  await writeFile(resolve('public/robots.txt'), 'User-agent: *\nAllow: /\nDisallow: /account\nDisallow: /admin\nDisallow: /checkout\nDisallow: /payment\nDisallow: /order-confirmation\nDisallow: /login\nDisallow: /register\nDisallow: /forgot-password\nDisallow: /design-system\n', 'utf8');
  console.warn('VITE_SITE_URL is unset; skipped sitemap generation to avoid publishing placeholder URLs.');
  process.exit(0);
}

let parsed;
try { parsed = new URL(base); } catch { throw new Error('VITE_SITE_URL must be an absolute public URL.'); }
if (!['https:', 'http:'].includes(parsed.protocol) || ['localhost', '127.0.0.1'].includes(parsed.hostname)) {
  throw new Error('VITE_SITE_URL must use a public deployment host.');
}

const routes = ['/', '/shop', '/men', '/women', '/shoes', '/accessories', '/about', '/contact', '/delivery', '/returns'];
const entries = routes.map((route) => `  <url><loc>${new URL(route, base).toString()}</loc></url>`).join('\n');
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
await writeFile(resolve('public/sitemap.xml'), xml, 'utf8');
const robots = `User-agent: *\nAllow: /\nDisallow: /account\nDisallow: /admin\nDisallow: /checkout\nDisallow: /payment\nDisallow: /order-confirmation\nDisallow: /login\nDisallow: /register\nDisallow: /forgot-password\nDisallow: /design-system\nSitemap: ${new URL('/sitemap.xml', base).toString()}\n`;
await writeFile(resolve('public/robots.txt'), robots, 'utf8');
console.log(`Generated sitemap for ${routes.length} public routes at ${base}.`);
