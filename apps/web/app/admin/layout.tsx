'use client';
import Link from 'next/link';
import { BRAND } from '@/lib/config';
import { LogoMark } from '@j3d/ui';
import { AppShell, type NavItem } from '@/components/AppShell';
import { MeProvider, useMe } from '@/components/MeContext';

const NAV: NavItem[] = [
  { href: '/admin', label: 'Overview', icon: 'grid', exact: true, group: 'Platform' },
  { href: '/admin/businesses', label: 'Businesses', icon: 'store' },
  { href: '/admin/users', label: 'Users', icon: 'users' },
  { href: '/admin/designs', label: 'Designs', icon: 'gem' },
  { href: '/admin/audit', label: 'Audit log', icon: 'list' },
  { href: '/dashboard', label: 'My studio', icon: 'back', group: 'Switch' },
];

function Gate({ children }: { children: React.ReactNode }) {
  const { me } = useMe();
  if (!me.user.isAdmin)
    return (
      <div className="boot">
        <div className="empty" style={{ maxWidth: 480 }}>
          <LogoMark size={56} letter={BRAND} />
          <h2 style={{ marginTop: 18 }}>Admins only</h2>
          <p className="muted">This area is for the platform team. Run <code>pnpm make-admin {me.user.email}</code> on the server to get access.</p>
          <Link href="/dashboard" className="btn gold">Back to my studio</Link>
        </div>
      </div>
    );
  return <AppShell nav={NAV} badge="Admin" variant="admin">{children}</AppShell>;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <MeProvider>
      <Gate>{children}</Gate>
    </MeProvider>
  );
}
