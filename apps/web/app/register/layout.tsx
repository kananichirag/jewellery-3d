import { BRAND } from '@/lib/config';
import { pageMeta } from '@/lib/seo';

export const metadata = pageMeta(
  '/register',
  'Create your free account',
  `Start free with ${BRAND}: upload five jewellery CAD designs and share each one as a realistic 360° view by link, QR code or WhatsApp. No card needed.`,
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
