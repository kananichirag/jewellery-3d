import { BRAND, COMPANY, SUPPORT_EMAIL } from '@/lib/config';
import { FAQS } from '@/components/site/content';

/**
 * SEO and GEO (generative-engine optimisation) facts, used by metadata, sitemap, robots, the web manifest and JSON-LD.
 * Server-only: read at build time.
 *
 * SITE_URL is the canonical origin. Set NEXT_PUBLIC_SITE_URL once the custom domain is live
 * (https://gemorbi.lkrcodeorbit.tech). Until then Vercel's production domain is used, so canonical links never
 * point at a domain that doesn't answer yet.
 */
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || (vercel ? `https://${vercel}` : 'http://localhost:3000')).replace(/\/+$/, '');

export { COMPANY };

export const TITLE = `${BRAND} – 360° 3D Jewellery Viewer for Jewellers`;
export const TAGLINE = 'Your jewellery in brilliant 360°';
export const DESCRIPTION =
  'Turn jewellery CAD files (GLB, STL, OBJ, Rhino 3DM) into a realistic, protected 360° 3D view with real gold and diamond sparkle. Share it with buyers by link, QR code or WhatsApp. Made in India for jewellers.';

/** Page metadata with its own canonical URL and matching Open Graph / X card (the site-wide image is inherited). */
export function pageMeta(path: string, title: string, description: string, opts: { index?: boolean } = {}) {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { type: 'website' as const, siteName: BRAND, locale: 'en_IN', url: path, title: `${title} · ${BRAND}`, description },
    twitter: { card: 'summary_large_image' as const, title: `${title} · ${BRAND}`, description },
    ...(opts.index === false ? { robots: { index: false, follow: true } } : {}),
  };
}

/** One plain sentence that says what the product is: repeated in JSON-LD, llms.txt and the OG image. */
export const ENTITY = `${BRAND} is a 3D jewellery platform by ${COMPANY.name} (Surat, India). Jewellers upload a CAD file and get a realistic, protected 360° viewer that buyers open from a link, QR code or WhatsApp, with no app and no download.`;

export const KEYWORDS = [
  '3D jewellery viewer',
  '360 jewellery viewer',
  'jewellery CAD to 3D',
  'jewelry 3D viewer',
  '3D ring viewer',
  'jewellery 3D configurator',
  'share jewellery design on WhatsApp',
  'jewellery QR code',
  'STL to 3D viewer',
  'Rhino 3DM viewer',
  'MatrixGold render',
  'JewelCAD 3D view',
  'diamond 3D render',
  'jewellery software India',
  BRAND,
];

/** Public, indexable pages (used by the sitemap). */
export const PUBLIC_PAGES: { path: string; priority: number; freq: 'weekly' | 'monthly' | 'yearly' }[] = [
  { path: '/', priority: 1, freq: 'weekly' },
  { path: '/solutions', priority: 0.8, freq: 'monthly' },
  { path: '/security', priority: 0.7, freq: 'monthly' },
  { path: '/export-guide', priority: 0.7, freq: 'monthly' },
  { path: '/contact', priority: 0.6, freq: 'monthly' },
  { path: '/register', priority: 0.6, freq: 'yearly' },
  { path: '/privacy', priority: 0.3, freq: 'yearly' },
  { path: '/terms', priority: 0.3, freq: 'yearly' },
  { path: '/delete-account', priority: 0.2, freq: 'yearly' },
];

const org = {
  '@type': 'Organization',
  '@id': `${COMPANY.url}/#organization`,
  name: COMPANY.name,
  url: COMPANY.url,
  address: { '@type': 'PostalAddress', addressLocality: 'Surat', addressRegion: 'Gujarat', addressCountry: 'IN' },
  ...(SUPPORT_EMAIL ? { email: SUPPORT_EMAIL } : {}),
};

/** Site-wide graph: the company, the website and the product. Everything here must stay true to what ships. */
export function siteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      org,
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: BRAND,
        description: DESCRIPTION,
        inLanguage: 'en-IN',
        publisher: { '@id': org['@id'] },
      },
      {
        '@type': 'SoftwareApplication',
        '@id': `${SITE_URL}/#software`,
        name: BRAND,
        url: SITE_URL,
        image: `${SITE_URL}/opengraph-image.jpg`,
        description: ENTITY,
        applicationCategory: 'DesignApplication',
        applicationSubCategory: '3D jewellery viewer',
        operatingSystem: 'Web browser',
        inLanguage: 'en-IN',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', name: 'Free', price: '0', priceCurrency: 'INR', description: 'Five designs free, no card needed.' },
        featureList: [
          'Upload GLB, GLTF, STL, OBJ and Rhino 3DM jewellery CAD files',
          'Automatic unit fixing, part splitting and stone detection',
          'Studio to set gold, platinum and gemstone materials and a price in ₹',
          'Realistic 360° viewer with diamond refraction, no app needed',
          'Share by link, QR code and WhatsApp enquiry button',
          'Encrypted, streamed viewer copy: the original file is never shared',
          'View and enquiry analytics',
        ],
        publisher: { '@id': org['@id'] },
      },
    ],
  };
}

/** FAQ rich result for the home page: the same questions shown on the page. */
export function faqJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  };
}

/** <script type="application/ld+json"> body, with `<` escaped (Next.js JSON-LD guide). */
export const ld = (data: unknown) => ({ __html: JSON.stringify(data).replace(/</g, '\\u003c') });
