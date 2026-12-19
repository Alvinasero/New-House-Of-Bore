const SITE_NAME = 'House of Bore';

function upsertMeta(attribute, key, content) {
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.append(element);
  }
  element.setAttribute('content', content);
}

function upsertLink(rel, href) {
  let element = document.head.querySelector(`link[rel="${rel}"]`);
  if (!element) {
    element = document.createElement('link');
    element.rel = rel;
    document.head.append(element);
  }
  element.href = href;
}

export function setPageMetadata({ title, description, path, image, noIndex = false, structuredData = [] }) {
  document.title = title;
  upsertMeta('name', 'description', description);
  upsertMeta('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');
  upsertMeta('property', 'og:type', 'website');
  upsertMeta('property', 'og:site_name', SITE_NAME);
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('name', 'twitter:card', image ? 'summary_large_image' : 'summary');
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);

  const configuredBase = import.meta.env.VITE_SITE_URL;
  const localHost = ['localhost', '127.0.0.1'].includes(window.location.hostname);
  const base = configuredBase || (localHost ? '' : window.location.origin);
  if (base && path) {
    const canonical = new URL(path, base).toString().split('?')[0].split('#')[0];
    upsertLink('canonical', canonical);
    upsertMeta('property', 'og:url', canonical);
  }
  if (image && (image.startsWith('https://') || image.startsWith('http://'))) {
    upsertMeta('property', 'og:image', image);
    upsertMeta('name', 'twitter:image', image);
  } else {
    document.head.querySelector('meta[property="og:image"]')?.remove();
    document.head.querySelector('meta[name="twitter:image"]')?.remove();
  }

  document.head.querySelectorAll('script[data-house-of-bore-jsonld]').forEach((node) => node.remove());
  structuredData.filter(Boolean).forEach((data) => {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.dataset.houseOfBoreJsonld = 'true';
    script.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
    document.head.append(script);
  });
}

export function siteBaseUrl() {
  const configured = import.meta.env.VITE_SITE_URL;
  if (configured) return configured.replace(/\/$/, '');
  if (!['localhost', '127.0.0.1'].includes(window.location.hostname)) return window.location.origin;
  return '';
}
