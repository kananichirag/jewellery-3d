import type { Metadata, Viewport } from 'next';
import { BRAND } from '@/lib/config';
import { MotionProvider } from '@/components/motion/MotionProvider';
import { THEME_SCRIPT } from '@/components/theme';
// Tokens, Tailwind and the layered area styles all come from app/globals.css. The studio adds studio.css itself.
import './globals.css';

export const metadata: Metadata = {
  title: { default: `${BRAND} – Your jewellery in brilliant 360°`, template: `%s · ${BRAND}` },
  description: 'Upload your jewellery CAD and share a realistic, protected 360° view with buyers on WhatsApp, QR codes and your website.',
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
      </head>
      <body suppressHydrationWarning>
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
