'use client';
import { usePathname } from 'next/navigation';
import { AppShell, PlanCard, type NavItem } from '@/components/AppShell';
import { MeProvider } from '@/components/MeContext';

const NAV: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: 'grid', exact: true },
  { href: '/dashboard/designs', label: 'My designs', icon: 'gem' },
  { href: '/dashboard/upload', label: 'Upload CAD', icon: 'upload' },
  { href: '/dashboard/analytics', label: 'Analytics', icon: 'chart' },
  { href: '/dashboard/settings', label: 'Settings', icon: 'gear' },
  { href: '/export-guide', label: 'Help & export guide', icon: 'help', external: true },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  // The design studio is a full-screen workspace with its own header
  const studio = /^\/dashboard\/designs\/[^/]+/.test(path);
  return (
    <MeProvider>
      {studio ? children : <AppShell nav={NAV} footer={<PlanCard />}>{children}</AppShell>}
    </MeProvider>
  );
}
