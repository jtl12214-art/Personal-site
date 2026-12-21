/** Vercel Production origin (canonical · og:url · og:image 절대 URL) */
export const SITE_ORIGIN = 'https://rv-website-mu.vercel.app';

export const OG_IMAGE_PATH = '/assets/images/og-default.jpg';

export const OG_IMAGE_URL = `${SITE_ORIGIN}${OG_IMAGE_PATH}`;

export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;
export const OG_IMAGE_TYPE = 'image/jpeg';

export const OG_IMAGE_ALT = 'RV | 공간과 일상의 스마트 디스플레이';

export const TWITTER_CARD = 'summary_large_image';

export function buildAbsoluteUrl(pathnameAndSearch: string): string {
  if (!pathnameAndSearch.startsWith('/')) {
    return `${SITE_ORIGIN}/${pathnameAndSearch}`;
  }
  return `${SITE_ORIGIN}${pathnameAndSearch}`;
}