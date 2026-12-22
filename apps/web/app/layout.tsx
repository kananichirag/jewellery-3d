import type { Metadata, Viewport } from 'next';
import { BRAND } from '@/lib/config';
import { COMPANY, DESCRIPTION, KEYWORDS, SITE_URL, TAGLINE, TITLE, ld, siteJsonLd } from '@/lib/seo';
import { MotionProvider } from '@/components/motion/MotionProvider';
import { THEME_SCRIPT } from '@/components/theme';
// Tokens, Tailwind and the layered area styles all come from app/globals.css. The studio adds studio.css itself.
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: `%s · ${BRAND}` },
  description: DESCRIPTION,
  applicationName: BRAND,
  keywords: KEYWORDS,
  authors: [{ name: COMPANY.name, url: COMPANY.url }],
  creator: COMPANY.name,
  publisher: COMPANY.name,
  category: 'technology',
  openGraph: {
    type: 'website',
    siteName: BRAND,
    title: `${BRAND} – ${TAGLINE}`,
    description: DESCRIPTION,
    locale: 'en_IN',
  },
  twitter: { card: 'summary_large_image', title: `${BRAND} – ${TAGLINE}`, description: DESCRIPTION },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { themeColor: '#0c0c0e' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: browser extensions (Guidde, ColorZilla, Grammarly…) add attributes to <html>/<body>
    // before React hydrates. This only silences attribute mismatches on these two elements, not in the app below.
    // data-app-theme is set by THEME_SCRIPT before paint (dashboard light/dark), hence suppressHydrationWarning too.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={ld(siteJsonLd())} />
      </head>
      <body suppressHydrationWarning>
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
