import type { Metadata, Viewport } from 'next';
import '@j3d/ui/theme.css';
import { BRAND } from '@/lib/config';
import './globals.css';

export const metadata: Metadata = {
  title: { default: `${BRAND} – Your jewellery in brilliant 360°`, template: `%s · ${BRAND}` },
  description: 'Upload your jewellery CAD and share a realistic, protected 360° view with buyers on WhatsApp, QR codes and your website.',
};
export const viewport: Viewport = { themeColor: '#0c0c0e' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
