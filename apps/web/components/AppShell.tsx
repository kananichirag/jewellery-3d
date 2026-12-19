'use client';
import { motion } from 'motion/react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Logo } from '@j3d/ui';
import { I } from '@/components/Icons';
import { useMe } from '@/components/MeContext';
import { api } from '@/lib/api';
import { BRAND } from '@/lib/config';

export interface NavItem {
  href: string;
  label: string;
  icon: keyof typeof I;
  /** match only this exact path (default: prefix match) */
  exact?: boolean;
  external?: boolean;
}

/** Sidebar + top bar used by the jeweller dashboard and the admin console. */
export function AppShell({ nav, children, footer, badge }: { nav: NavItem[]; children: React.ReactNode; footer?: React.ReactNode; badge?: string }) {
  const { me } = useMe();
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false); // mobile sidebar
  const [menu, setMenu] = useState(false); // user menu
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => setOpen(false), [path]);
  // Escape closes the mobile sidebar and the user menu
  useEffect(() => {
    if (!open && !menu) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && (setOpen(false), setMenu(false));
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, menu]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !menuRef.current?.contains(e.target as Node) && setMenu(false);
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [menu]);

  async function logout() {
    await api('/auth/logout', { method: 'POST' }).catch(() => {});
    router.replace('/login');
  }

  const active = (n: NavItem) => (n.exact ? path === n.href : path === n.href || path.startsWith(`${n.href}/`));
  const initials = (me.user.name || me.user.email)
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

  return (
    <div className={`shell ${open ? 'nav-open' : ''}`}>
      <aside className="side" aria-label="Main navigation">
        <Link href={nav[0]!.href} className="side-logo">
          <Logo name={BRAND} size={24} />
          {badge && <span className="side-badge">{badge}</span>}
        </Link>
        <nav>
          {nav.map((n) => {
            const Icon = I[n.icon];
            return (
              <Link key={n.href} href={n.href} className={active(n) ? 'on' : ''} target={n.external ? '_blank' : undefined}>
                <Icon width={18} />
                {n.label}
              </Link>
            );
          })}
        </nav>
        <span className="spacer" />
        {footer}
      </aside>
      <div className="side-scrim" onClick={() => setOpen(false)} />

      <div className="main">
        <header className="topbar">
          <button className="icon-btn burger" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}><I.menu /></button>
          <Link href="/dashboard" className="top-logo"><Logo name={BRAND} size={20} /></Link>
          <span className="spacer" />
          {me.business.suspended && <span className="chip-status failed">Account suspended</span>}
          <div className="user-menu" ref={menuRef}>
            <button className="user-btn" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-haspopup="menu" aria-label="Account menu">
              <span className="avatar">{initials}</span>
              <span className="who">
                <b>{me.user.name || me.user.email}</b>
                <small>{me.business.name}</small>
              </span>
              <I.chevron />
            </button>
            {menu && (
              <div className="menu-pop">
                <div className="menu-head">
                  <b>{me.user.name || 'Your account'}</b>
                  <small>{me.user.email}</small>
                </div>
                <Link href="/dashboard" onClick={() => setMenu(false)}><I.grid width={16} /> Dashboard</Link>
                <Link href="/dashboard/settings" onClick={() => setMenu(false)}><I.gear width={16} /> Settings</Link>
                {me.user.isAdmin && <Link href="/admin" onClick={() => setMenu(false)}><I.shield width={16} /> Admin console</Link>}
                <button onClick={logout}><I.logout width={16} /> Log out</button>
              </div>
            )}
          </div>
        </header>
        <main className="content">
          {/* page-enter: a short rise on every route change (no exit, so navigation never waits) */}
          <motion.div key={path} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}

/** Sidebar footer card: current plan + usage + upgrade (jeweller dashboard). */
export function PlanCard() {
  const { me } = useMe();
  const max = me.plan.maxDesigns;
  return (
    <div className="plan-card">
      <span className="eyebrow">{me.plan.name} plan</span>
      <div className="small muted">{me.usage.designs} of {max ?? '∞'} designs used</div>
      {max !== null && <div className="meter"><div style={{ width: `${Math.min(100, (me.usage.designs / max) * 100)}%` }} /></div>}
      {me.plan.code !== 'business' && <Link href="/dashboard/settings?tab=plan" className="btn gold sm">Upgrade plan</Link>}
    </div>
  );
}
