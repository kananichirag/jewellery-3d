import { BRAND } from '@/lib/config';
import { pageMeta } from '@/lib/seo';

export const metadata = pageMeta('/login', 'Log in', `Log in to your ${BRAND} studio to upload jewellery CAD files and share 360° views.`, { index: false });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
