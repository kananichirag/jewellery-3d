import type { Metadata, Viewport } from 'next';
import { BRAND } from '@/lib/config';
import { MotionProvider } from '@/components/motion/MotionProvider';
// Tokens first, then Tailwind + the layered area styles (see app/globals.css). The studio adds studio.css itself.
import '@j3d/ui/theme.css';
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
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
