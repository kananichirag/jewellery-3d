'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { I } from '@/components/Icons';
import { AppShell, PlanCard, type NavItem } from '@/components/AppShell';
import { MeProvider, useMe } from '@/components/MeContext';
import { ImpersonationBar } from '@/components/ImpersonationBar';

// `group` starts a sidebar section; `tab` puts the item in the phone tab bar (`main` = raised centre button).
const NAV: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: 'grid', exact: true, group: 'Workspace', tab: 'Home' },
  { href: '/dashboard/designs', label: 'My designs', icon: 'gem', tab: 'Designs' },
  { href: '/dashboard/upload', label: 'Upload CAD', icon: 'upload', tab: 'Upload', main: true },
  { href: '/dashboard/analytics', label: 'Analytics', icon: 'chart', group: 'Insights', tab: 'Analytics' },
  { href: '/dashboard/settings', label: 'Settings', icon: 'gear', group: 'Account', tab: 'Settings' },
];
const LINKS: NavItem[] = [{ href: '/export-guide', label: 'Help & export guide', icon: 'help', external: true }];

/** Platform admins also get a visible way into the admin console from their own studio. */
const ADMIN_LINK: NavItem = { href: '/admin', label: 'Admin console', icon: 'shield', group: 'Platform' };

function Shell({ children }: { children: React.ReactNode }) {
  const { me } = useMe();
  const path = usePathname();
  // The top bar's main action: start an upload (hidden on the upload page itself)
  const action = path.startsWith('/dashboard/upload') ? null : (
    <Link href="/dashboard/upload" className="btn gold sm top-action"><I.upload width={15} /> <span>Upload</span></Link>
  );
  return (
    <AppShell nav={me.user.isAdmin ? [...NAV, ADMIN_LINK] : NAV} footer={<PlanCard />} links={LINKS} action={action}>
      {children}
    </AppShell>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  // The design studio is a full-screen workspace with its own header
  const studio = /^\/dashboard\/designs\/[^/]+/.test(path);
  return (
    <MeProvider>
      {studio ? children : <Shell>{children}</Shell>}
      <ImpersonationBar />
    </MeProvider>
  );
}
