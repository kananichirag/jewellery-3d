'use client';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Logo } from '@j3d/ui';
import { BRAND } from '@/lib/config';

const DiamondHero = dynamic(() => import('@/components/DiamondHero'), { ssr: false });

/** Split auth layout: live 3D diamond on the left, a centred card with Log in / Sign up tabs on the right. */
export function AuthShell({ mode, title, subtitle, children, footer }: { mode: 'login' | 'register' | 'other'; title?: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <main className="auth2">
      <div className="auth-art">
        <div className="auth-diamond"><DiamondHero /></div>
        <div className="auth-quote">
          “The buyer turned the ring in her hand before it was ever cast.”
          <small>{BRAND} · 360° jewellery studio</small>
        </div>
      </div>
      <div className="auth-side">
        <div className="auth-card">
          <Link href="/" className="auth-logo"><Logo name={BRAND} size={30} /></Link>
          {mode !== 'other' ? (
            <div className="auth-tabs">
              <Link href="/login" className={mode === 'login' ? 'on' : ''}>Log in</Link>
              <Link href="/register" className={mode === 'register' ? 'on' : ''}>Sign up</Link>
            </div>
          ) : null}
          {(title || subtitle) && (
            <div className="auth-title">
              {title && <h2>{title}</h2>}
              {subtitle && <p>{subtitle}</p>}
            </div>
          )}
          {children}
          {footer && <div className="auth-foot">{footer}</div>}
        </div>
      </div>
    </main>
  );
}

/** Input with a leading icon (placeholder as the visible hint, aria-label for screen readers). */
export function Field({ icon, label, ...input }: { icon: React.ReactNode; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="field">
      <span className="field-ico">{icon}</span>
      <input aria-label={label} placeholder={label} {...input} />
    </label>
  );
}
