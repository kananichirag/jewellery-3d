'use client';
import { motion } from 'motion/react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Logo } from '@j3d/ui';
import { BRAND } from '@/lib/config';
import FloatingGems from '@/components/site/FloatingGems';
import { PasswordInput } from '@/components/PasswordInput';

const DiamondHero = dynamic(() => import('@/components/DiamondHero'), { ssr: false });

/**
 * Split auth layout. Left (≥1024px): a black-velvet "vitrine" with the live 3D diamond and floating cut stones.
 * Right: an ivory page with the form card and Log in / Sign up tabs. Phones get the card alone, with two small stones.
 * The pages' own markup (.auth-form, Field, .btn.gold …) is unchanged.
 */
export function AuthShell({ mode, title, subtitle, children, footer }: { mode: 'login' | 'register' | 'other'; title?: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <main className="theme-light site-light grid min-h-dvh bg-bg text-ink lg:grid-cols-[1.05fr_1fr]">
      <div className="theme-dark relative hidden overflow-hidden bg-[#0b0b0d] lg:block">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(55%_50%_at_50%_45%,rgba(212,178,122,0.16),transparent_70%)]" />
        <div className="absolute inset-0 [&_canvas]:!pointer-events-auto">
          <DiamondHero />
        </div>
        <FloatingGems
          gems={[
            { id: 'pear', x: 9, y: 12, size: 74, depth: 40, rotate: -20 },
            { id: 'emerald', x: 78, y: 18, size: 64, depth: 60, rotate: 14, blur: true },
            { id: 'heart', x: 80, y: 66, size: 58, depth: 30, rotate: -8 },
          ]}
        />
        <Link href="/" className="absolute top-8 left-10 z-10 rounded-lg" aria-label={`${BRAND} home`}>
          <Logo name={BRAND} size={26} />
        </Link>
        <motion.blockquote
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 1 }}
          className="pointer-events-none absolute right-12 bottom-12 left-10 m-0 max-w-lg font-serif text-[clamp(24px,2.3vw,32px)] leading-[1.2] text-ink"
        >
          “The buyer turned the ring in her hand before it was ever cast.”
          <footer className="mt-4 font-sans text-[11px] tracking-[0.26em] text-gold uppercase">{BRAND} · 3D jewellery studio</footer>
        </motion.blockquote>
        <div aria-hidden className="absolute top-[15%] right-0 bottom-[15%] w-px bg-fire opacity-50 [mask-image:linear-gradient(transparent,#000_30%,#000_70%,transparent)]" />
      </div>

      <div className="relative grid place-items-center overflow-hidden px-3 py-8 sm:px-6 sm:py-14">
        <div aria-hidden className="pointer-events-none absolute -top-32 left-1/2 h-72 w-[40rem] max-w-[160vw] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(148,112,47,0.14),transparent)]" />
        <img src="/gems/round-sm.webp" alt="" aria-hidden width={72} height={72} className="pointer-events-none absolute top-6 right-5 w-14 animate-float opacity-90 motion-reduce:animate-none lg:hidden" />
        <img src="/gems/pear-sm.webp" alt="" aria-hidden width={56} height={56} className="pointer-events-none absolute bottom-8 left-4 w-11 rotate-[-24deg] opacity-80 lg:hidden" />

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="relative grid w-full max-w-[440px] gap-6 rounded-[28px] border border-line bg-surface px-5 pt-8 pb-7 shadow-deep sm:px-9 sm:pt-10 [&_.auth-form]:grid [&_.auth-form]:gap-3.5 [&_.auth-form_.btn.gold]:mt-1 [&_.auth-form_.btn.gold]:h-12"
        >
          <Link href="/" className="justify-self-center rounded-lg lg:hidden" aria-label={`${BRAND} home`}>
            <Logo name={BRAND} size={28} />
          </Link>
          {mode !== 'other' ? (
            <div className="relative grid grid-cols-2 rounded-full bg-surface-2 p-1" role="navigation" aria-label="Account">
              {(['login', 'register'] as const).map((m) => (
                <Link
                  key={m}
                  href={`/${m}`}
                  aria-current={mode === m ? 'page' : undefined}
                  className={`relative z-10 rounded-full py-2.5 text-center text-[14px] transition-colors ${mode === m ? 'text-[#f8f5ef]' : 'text-muted hover:text-ink'}`}
                >
                  {mode === m && <motion.span layoutId="auth-tab" className="absolute inset-0 -z-10 rounded-full bg-[#16120c]" />}
                  {m === 'login' ? 'Log in' : 'Sign up'}
                </Link>
              ))}
            </div>
          ) : null}
          <div className="grid gap-1.5 text-center">
            <h1 className="m-0 font-serif text-[clamp(28px,6vw,34px)] leading-tight font-display">{title ?? (mode === 'register' ? 'Create your studio' : 'Welcome back')}</h1>
            {subtitle ? <p className="m-0 text-[14px] text-muted">{subtitle}</p> : mode === 'login' ? <p className="m-0 text-[14px] text-muted">Log in to your designs, links and enquiries.</p> : null}
          </div>
          {children}
          {footer && <div className="text-center text-[13px] text-muted">{footer}</div>}
        </motion.div>
      </div>
    </main>
  );
}

/** Input with a leading icon (placeholder as the visible hint, aria-label for screen readers). */
export function Field({ icon, label, ...input }: { icon: React.ReactNode; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="field">
      <span className="field-ico">{icon}</span>
      {input.type === 'password' ? <PasswordInput aria-label={label} placeholder={label} {...input} /> : <input aria-label={label} placeholder={label} {...input} />}
    </label>
  );
}
