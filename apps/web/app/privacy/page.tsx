import DocPage from '@/components/site/DocPage';
import { pageMeta } from '@/lib/seo';
import { BRAND } from '@/lib/config';

export const metadata = pageMeta('/privacy', 'Privacy policy', `How ${BRAND} collects, uses and protects your account data and jewellery design files.`);

export default function Page() {
  return <DocPage file="privacy-policy.md" eyebrow="Legal" gem="oval" />;
}
