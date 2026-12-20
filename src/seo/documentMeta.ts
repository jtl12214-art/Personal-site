export type OgType = 'website' | 'article';

export interface DocumentMetaSnapshot {
  title: string;
  description: string;
  ogType?: OgType;
  robots?: string;
}

const OG_SITE_NAME = 'RV';
const OG_LOCALE = 'ko_KR';

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  const selector = `meta[${attr}="${CSS.escape(key)}"]`;
  let element = document.head.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attr, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function removeMetaByName(name: string) {
  document.head.querySelector(`meta[name="${CSS.escape(name)}"]`)?.remove();
}

export function normalizeMetaDescription(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .trim();
}

export function applyDocumentMeta(meta: DocumentMetaSnapshot) {
  document.title = meta.title;
  upsertMeta('name', 'description', meta.description);
  upsertMeta('property', 'og:title', meta.title);
  upsertMeta('property', 'og:description', meta.description);
  upsertMeta('property', 'og:type', meta.ogType ?? 'website');
  upsertMeta('property', 'og:site_name', OG_SITE_NAME);
  upsertMeta('property', 'og:locale', OG_LOCALE);

  if (meta.robots) {
    upsertMeta('name', 'robots', meta.robots);
  } else {
    removeMetaByName('robots');
  }
}