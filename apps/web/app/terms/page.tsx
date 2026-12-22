import DocPage from '@/components/site/DocPage';
import { pageMeta } from '@/lib/seo';
import { BRAND } from '@/lib/config';

export const metadata = pageMeta('/terms', 'Terms of service', `The terms for using ${BRAND}, the 3D jewellery viewer platform.`);

export default function Page() {
  return <DocPage file="terms.md" eyebrow="Legal" gem="emerald" />;
}
