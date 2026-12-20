'use client';
import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Fragment, useEffect, useRef, useState } from 'react';
import { Logo } from '@j3d/ui';
import { I } from '@/components/Icons';
import { useMe } from '@/components/MeContext';
import { ThemePicker, ThemeToggle } from '@/components/ThemeToggle';
import { api } from '@/lib/api';
import { BRAND } from '@/lib/config';

export interface NavItem {
  href: string;
  label: string;
  icon: keyof typeof I;
  /** match only this exact path (default: prefix match) */
  exact?: boolean;
  external?: boolean;
  /** sidebar section heading this item starts (e.g. "Workspace") */
  group?: string;
  /** short label for the phone tab bar; items with `tab` appear there (jeweller studio) */
  tab?: string;
  /** the tab bar's raised centre button */
  main?: boolean;
}

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Sidebar + top bar for the jeweller studio (variant "studio") and the admin console (variant "admin").
 *
 * - Sidebar: grouped links; the active pill glides between items (shared layout animation).
 * - Top bar: breadcrumb, the page's main action, theme toggle, animated account menu with an Appearance switch.
 * - Phones: items marked `tab` become a bottom tab bar (studio); otherwise the sidebar slides in from a burger.
 * - variant="admin": ice-blue accent, "Platform console" banner and an admin pill, so a platform admin always knows
 *   whether they are acting on the whole platform or inside their own studio.
 */
export function AppShell({ nav, children, footer, badge, variant = 'studio', action, links }: {
  nav: NavItem[];
  children: React.ReactNode;
  footer?: React.ReactNode;
  badge?: string;
  variant?: 'studio' | 'admin';
  /** main call to action shown in the top bar (e.g. Upload) */
  action?: React.ReactNode;
  /** small links at the bottom of the sidebar (e.g. Help) */
  links?: NavItem[];
}) {
  const { me } = useMe();
  const path = usePathname();
  const router = useRouter();
  const admin = variant === 'admin';
  const [open, setOpen] = useState(false); // phone sidebar
  const [menu, setMenu] = useState(false); // account menu
  const menuRef = useRef<HTMLDivElement>(null);
  const tabs = nav.filter((n) => n.tab);

  useEffect(() => setOpen(false), [path]);
  useEffect(() => setMenu(false), [path]);
  // Escape closes the phone sidebar and the account menu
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

  const isOn = (n: NavItem) => !n.external && (n.exact ? path === n.href : path === n.href || path.startsWith(`${n.href}/`));
  const current = nav.find(isOn);
  let group = '';
  for (const n of nav) {
    if (n.group) group = n.group;
    if (n === current) break;
  }
  const initials = (me.user.name || me.user.email)
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');

  return (
    <div className={`shell ${admin ? 'shell-admin' : ''} ${tabs.length ? 'has-tabbar' : ''} ${open ? 'nav-open' : ''}`}>
      <aside className="side" aria-label="Main navigation">
        <Link href={nav[0]!.href} className="side-logo">
          <Logo name={BRAND} size={22} />
          {badge && <span className="side-badge">{badge}</span>}
        </Link>
        {admin && (
          <div className="admin-banner">
            <span className="admin-banner-ico"><I.shield width={16} /></span>
            <div>
              <b>Platform console</b>
              <small>Every business, user and design</small>
            </div>
          </div>
        )}
        <nav>
          {nav.map((n) => {
            const Icon = I[n.icon];
            const on = isOn(n);
            return (
              <Fragment key={n.href}>
                {n.group && <div className="side-group">{n.group}</div>}
                <Link href={n.href} className={`${on ? 'on' : ''} ${n.icon === 'back' ? 'back' : ''}`} aria-current={on ? 'page' : undefined} target={n.external ? '_blank' : undefined}>
                  {on && <motion.span layoutId={`nav-pill-${variant}`} className="nav-pill" transition={{ type: 'spring', stiffness: 360, damping: 34 }} />}
                  <Icon width={18} />
                  {n.label}
                </Link>
              </Fragment>
            );
          })}
        </nav>
        <span className="spacer" />
        <div className="side-foot">
          {footer}
          {links?.map((l) => {
            const Icon = I[l.icon];
            return (
              <Link key={l.href} href={l.href} className="side-link" target={l.external ? '_blank' : undefined}>
                <Icon width={16} /> {l.label}
                {l.external && <I.external width={12} className="ml-auto opacity-60" />}
              </Link>
            );
          })}
        </div>
      </aside>
      <div className="side-scrim" onClick={() => setOpen(false)} />

      <div className="main">
        <header className="topbar">
          <button className="icon-btn burger" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}><I.menu /></button>
          <Link href={nav[0]!.href} className="top-logo" aria-label={`${BRAND} home`}><Logo name={BRAND} size={18} /></Link>
          {current && (
            <div className="crumbs">
              {group && <><span>{group}</span><i /></>}
              <AnimatePresence mode="wait" initial={false}>
                <motion.b key={current.label} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3, ease: EASE }}>
                  {current.label}
                </motion.b>
              </AnimatePresence>
            </div>
          )}
          <span className="spacer" />
          {me.business.suspended && <span className="chip-status failed">Account suspended</span>}
          {admin && <span className="admin-pill"><I.shield width={14} /> <span>Platform admin</span></span>}
          {action}
          <ThemeToggle />
          <div className="user-menu" ref={menuRef}>
            <button className="user-btn" onClick={() => setMenu((m) => !m)} aria-expanded={menu} aria-haspopup="menu" aria-label="Account menu">
              <span className="avatar">{initials}</span>
              <span className="who">
                <b>{me.user.name || me.user.email}</b>
                <small>{me.business.name}</small>
              </span>
              <motion.span animate={{ rotate: menu ? 180 : 0 }} transition={{ duration: 0.35, ease: EASE }} className="chev"><I.chevron /></motion.span>
            </button>
            <AnimatePresence>
              {menu && (
                <motion.div
                  className="menu-pop"
                  role="menu"
                  initial={{ opacity: 0, scale: 0.95, y: -6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97, y: -4, transition: { duration: 0.18 } }}
                  transition={{ duration: 0.32, ease: EASE }}
                >
                  <div className="menu-head">
                    <b>{me.user.name || 'Your account'}</b>
                    <small>{me.user.email}</small>
                  </div>
                  {me.user.isAdmin && <Link href="/admin" role="menuitem"><I.shield width={16} /> Admin console</Link>}
                  <Link href="/dashboard" role="menuitem"><I.grid width={16} /> {me.user.isAdmin ? 'My studio' : 'Dashboard'}</Link>
                  <Link href="/dashboard/settings" role="menuitem"><I.gear width={16} /> Settings</Link>
                  <Link href="/export-guide" target="_blank" role="menuitem"><I.help width={16} /> Help & export guide</Link>
                  <div className="menu-sep" />
                  <div className="menu-theme">
                    <span>Appearance</span>
                    <ThemePicker />
                  </div>
                  <div className="menu-sep" />
                  <button onClick={logout} role="menuitem"><I.logout width={16} /> Log out</button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </header>
        <main className="content">
          {/* page enter: a soft rise on every route change (no exit, so navigation never waits) */}
          <motion.div key={path} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease: EASE }}>
            {children}
          </motion.div>
        </main>
      </div>

      {tabs.length > 0 && (
        <nav className="tabbar" aria-label="Quick navigation">
          {tabs.map((t) => {
            const Icon = I[t.icon];
            const on = isOn(t);
            return (
              <Link key={t.href} href={t.href} className={`${on ? 'on' : ''} ${t.main ? 'tab-main' : ''}`} aria-current={on ? 'page' : undefined}>
                {on && !t.main && <motion.span layoutId="tab-pill" className="tab-pill" transition={{ type: 'spring', stiffness: 380, damping: 34 }} />}
                <span className="grid place-items-center"><Icon width={t.main ? 20 : 19} /></span>
                <span>{t.tab}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}

/** Sidebar footer card: current plan + usage + upgrade (jeweller studio). */
export function PlanCard() {
  const { me } = useMe();
  const max = me.plan.maxDesigns;
  return (
    <div className="plan-card">
      <span className="eyebrow">{me.plan.name} plan <em>{max === null ? 'Unlimited' : `${me.usage.designs} / ${max}`}</em></span>
      {max !== null && (
        <div className="meter">
          <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(100, (me.usage.designs / max) * 100)}%` }} transition={{ duration: 0.9, ease: EASE, delay: 0.2 }} />
        </div>
      )}
      {me.plan.code !== 'business' && <Link href="/dashboard/settings?tab=plan" className="btn gold sm">Upgrade plan</Link>}
    </div>
  );
}
