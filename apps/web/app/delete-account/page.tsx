import DocPage from '@/components/site/DocPage';
import { pageMeta } from '@/lib/seo';
import { BRAND } from '@/lib/config';

export const metadata = pageMeta('/delete-account', 'Delete your account', `How to delete your ${BRAND} account and all of your designs.`);

export default function Page() {
  return <DocPage file="account-deletion.md" eyebrow="Account" gem="cushion" />;
}
