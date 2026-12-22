import { pageMeta } from '@/lib/seo';

export const metadata = pageMeta('/forgot', 'Reset your password', 'Get a code by email to reset your password.', { index: false });

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
