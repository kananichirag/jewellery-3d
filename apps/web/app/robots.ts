import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

/** Public pages are open to search engines and AI crawlers; the signed-in app and the API proxy are not. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/dashboard', '/admin', '/api/'] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
