import {
  buildAbsoluteUrl,
  OG_IMAGE_ALT,
  OG_IMAGE_HEIGHT,
  OG_IMAGE_TYPE,
  OG_IMAGE_URL,
  OG_IMAGE_WIDTH,
  TWITTER_CARD,
} from './siteConstants';

export type OgType = 'website' | 'article';

export interface DocumentMetaSnapshot {
  title: string;
  description: string;
  ogType?: OgType;
  robots?: string;
  /** 예: `/about`, `/newsroom?article=2026.11.30` */
  canonicalPath?: string;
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

function upsertCanonical(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.href = href;
}

function applySharedSocialImage() {
  upsertMeta('property', 'og:image', OG_IMAGE_URL);
  upsertMeta('property', 'og:image:secure_url', OG_IMAGE_URL);
  upsertMeta('property', 'og:image:width', String(OG_IMAGE_WIDTH));
  upsertMeta('property', 'og:image:height', String(OG_IMAGE_HEIGHT));
  upsertMeta('property', 'og:image:type', OG_IMAGE_TYPE);
  upsertMeta('property', 'og:image:alt', OG_IMAGE_ALT);
  upsertMeta('name', 'twitter:card', TWITTER_CARD);
  upsertMeta('name', 'twitter:image', OG_IMAGE_URL);
}

export function normalizeMetaDescription(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .trim();
}

export function applyDocumentMeta(meta: DocumentMetaSnapshot) {
  const pageUrl = buildAbsoluteUrl(meta.canonicalPath ?? '/');

  document.title = meta.title;
  upsertMeta('name', 'description', meta.description);
  upsertMeta('property', 'og:title', meta.title);
  upsertMeta('property', 'og:description', meta.description);
  upsertMeta('property', 'og:type', meta.ogType ?? 'website');
  upsertMeta('property', 'og:site_name', OG_SITE_NAME);
  upsertMeta('property', 'og:locale', OG_LOCALE);
  upsertMeta('property', 'og:url', pageUrl);
  upsertCanonical(pageUrl);

  applySharedSocialImage();
  upsertMeta('name', 'twitter:title', meta.title);
  upsertMeta('name', 'twitter:description', meta.description);

  if (meta.robots) {
    upsertMeta('name', 'robots', meta.robots);
  } else {
    removeMetaByName('robots');
  }
}