'use client';
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Logo } from '@j3d/ui';
import { I } from '@/components/Icons';
import { getLenis } from '@/components/motion/SmoothScroll';
import { gemSrc } from '@/components/site/gems';
import { BRAND, SUPPORT_EMAIL, SUPPORT_WHATSAPP } from '@/lib/config';

const LINKS = [
  { href: '/#how', label: 'How it works', note: 'CAD in, 360° out' },
  { href: '/solutions', label: 'Solutions', note: 'Jewellers, makers, designers' },
  { href: '/security', label: 'Security', note: 'How designs stay protected' },
  { href: '/#pricing', label: 'Pricing', note: 'Start free' },
  { href: '/#faq', label: 'FAQ', note: 'Before you upload' },
  { href: '/contact', label: 'Contact', note: 'Talk to us' },
];
/** the inline links show from this width up; below it the burger menu takes over */
const WIDE = '(min-width: 1100px)';
const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Marketing header.
 * - At the top of the page: a transparent, full-width bar over the hero.
 * - Once scrolled: it condenses into a floating glass pill, held off the top edge (flow-root stops its margin collapsing
 *   out of the header), with a scroll-progress hairline along its bottom edge.
 * - Scrolling down hides it, scrolling up brings it back (never while the menu is open or near the top).
 * - Desktop links share one sliding hover highlight; the current page carries a gold dot.
 * - Phones and tablets: a full-height menu sheet. It is a sibling of <header> on purpose: the bar's backdrop-filter
 *   would otherwise become the containing block of the fixed sheet and clip it.
 * `overDark`: the page opens on a dark hero, so the transparent bar uses light text until it condenses.
 */
export function SiteNav({ overDark = false }: { overDark?: boolean } = {}) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const path = usePathname();

  const { scrollY, scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 220, damping: 40, restDelta: 0.001 });
  useMotionValueEvent(scrollY, 'change', (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setScrolled(y > 12);
    if (y < 320) setHidden(false);
    else if (y - prev > 6) setHidden(true);
    else if (prev - y > 6) setHidden(false);
  });
  useEffect(() => setScrolled(window.scrollY > 12), []);

  // Close on navigation and on Escape; lock the page behind the open menu
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const wide = window.matchMedia(WIDE);
    const onWide = () => wide.matches && setOpen(false);
    window.addEventListener('keydown', onKey);
    wide.addEventListener('change', onWide);
    document.documentElement.classList.add('menu-lock');
    getLenis()?.stop();
    return () => {
      window.removeEventListener('keydown', onKey);
      wide.removeEventListener('change', onWide);
      document.documentElement.classList.remove('menu-lock');
      getLenis()?.start();
    };
  }, [open]);

  /**
   * Links close the menu. Links to a home page section (`/#pricing`…) are driven by <PageTransition>: a glide on
   * the home page, a curtain + page change + slow glide elsewhere.
   */
  function goTo() {
    setOpen(false);
  }

  const isActive = (href: string) => !href.includes('#') && path.startsWith(href);
  const solid = scrolled || open;

  return (
    <>
      <motion.header
        className={`sticky top-0 z-[var(--z-nav)] flow-root h-[68px] lg:h-[76px] ${overDark && !solid ? 'theme-dark' : ''}`}
        initial={false}
        animate={{ y: hidden && !open ? '-110%' : '0%' }}
        transition={{ duration: 0.5, ease: EASE }}
      >
        <div
          className={`relative mx-auto flex items-center gap-3 transition-[width,max-width,height,margin,border-radius,background-color,border-color,box-shadow,padding] duration-700 ease-lux ${
            solid
              ? 'mt-3 h-[52px] w-[calc(100%-24px)] max-w-[1160px] rounded-full border border-line bg-bg/92 pr-1.5 pl-4 shadow-[0_18px_50px_-24px_rgba(40,28,10,0.45)] backdrop-blur-xl backdrop-saturate-150 sm:pl-5 lg:mt-4 lg:h-[56px]'
              : 'mt-0 h-full w-full max-w-[1320px] rounded-none border border-transparent bg-transparent px-[var(--gutter)]'
          } ${open ? '!bg-bg !backdrop-blur-none' : ''}`}
        >
          <Link href="/" aria-label={`${BRAND} home`} className="shrink-0 rounded-lg">
            <Logo name={BRAND} size={solid ? 24 : 27} />
          </Link>

          <nav aria-label="Main" className="ml-auto hidden items-center min-[1100px]:flex" onMouseLeave={() => setHover(null)}>
            {LINKS.map((l) => {
              const active = isActive(l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={goTo}
                  onMouseEnter={() => setHover(l.href)}
                  onFocus={() => setHover(l.href)}
                  onBlur={() => setHover(null)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative rounded-full px-3.5 py-2 text-[13.5px] font-medium tracking-[0.005em] transition-colors duration-300 ${active || hover === l.href ? 'text-ink' : 'text-ink-2'}`}
                >
                  {hover === l.href && (
                    <motion.span layoutId="nav-hover" className="absolute inset-0 rounded-full bg-gold/12" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />
                  )}
                  <span className="relative">{l.label}</span>
                  {active && <span className="absolute bottom-[3px] left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-gold" />}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1.5 min-[1100px]:ml-4">
            <Link href="/login" className="hidden rounded-full px-3.5 py-2 text-[13.5px] font-medium text-ink-2 transition-colors hover:text-ink sm:inline-flex">
              Log in
            </Link>
            <Link href="/register" className="btn gold sm group max-[359px]:!hidden">
              Start free
              <I.arrow width={14} height={14} className="transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
            <button
              className="grid h-10 w-10 place-items-center rounded-full text-ink transition-colors hover:bg-gold/12 min-[1100px]:hidden"
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              aria-controls="site-menu"
              onClick={() => setOpen((v) => !v)}
            >
              <span aria-hidden className="relative block h-[11.5px] w-5">
                <span className={`absolute left-0 h-[1.5px] w-5 rounded-full bg-current transition-[transform,top] duration-500 ease-lux ${open ? 'top-[5px] rotate-45' : 'top-0'}`} />
                <span className={`absolute top-[5px] left-0 h-[1.5px] rounded-full bg-current transition-all duration-300 ${open ? 'w-0 opacity-0' : 'w-3.5 opacity-100'}`} />
                <span className={`absolute left-0 h-[1.5px] w-5 rounded-full bg-current transition-[transform,top] duration-500 ease-lux ${open ? 'top-[5px] -rotate-45' : 'top-[10px]'}`} />
              </span>
            </button>
          </div>

          {/* scroll progress along the bottom of the condensed bar */}
          <motion.span
            aria-hidden
            className={`pointer-events-none absolute right-7 bottom-[-1px] left-7 h-px origin-left bg-fire transition-opacity duration-500 ${solid && !open ? 'opacity-100' : 'opacity-0'}`}
            style={{ scaleX: progress }}
          />
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="site-menu"
            key="sheet"
            initial={{ clipPath: 'inset(0% 0% 100% 0%)' }}
            animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
            exit={{ clipPath: 'inset(0% 0% 100% 0%)', transition: { duration: 0.45, ease: EASE } }}
            transition={{ duration: 0.6, ease: EASE }}
            className="fixed inset-0 z-[calc(var(--z-nav)-1)] flex flex-col overflow-x-clip overflow-y-auto overscroll-contain bg-bg px-[var(--gutter)] pt-[88px] pb-8"
            data-lenis-prevent
          >
            <img
              src={gemSrc('pear', true)}
              alt=""
              aria-hidden
              width={192}
              height={192}
              className="pointer-events-none absolute right-[-28px] bottom-[150px] w-28 rotate-[18deg] opacity-60 drop-shadow-[0_20px_30px_rgba(40,28,10,0.25)]"
            />
            <nav aria-label="Mobile" className="relative grid">
              {LINKS.map((l, i) => (
                <motion.div key={l.href} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 + i * 0.05, duration: 0.6, ease: EASE }}>
                  <Link
                    href={l.href}
                    onClick={goTo}
                    aria-current={isActive(l.href) ? 'page' : undefined}
                    className="group flex items-center gap-4 border-b border-line py-3.5"
                  >
                    <span className="w-6 font-serif text-[13px] text-gold">{String(i + 1).padStart(2, '0')}</span>
                    <span className="grid flex-1 gap-0.5">
                      <span className="font-serif text-[clamp(24px,6.6vw,32px)] leading-tight text-ink">{l.label}</span>
                      <span className="text-[12.5px] text-muted">{l.note}</span>
                    </span>
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line-strong text-gold transition-colors group-hover:border-gold">
                      <I.arrow width={16} height={16} />
                    </span>
                  </Link>
                </motion.div>
              ))}
            </nav>
            <motion.div
              className="relative mt-auto grid gap-3 pt-10"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45, duration: 0.6, ease: EASE }}
            >
              <div className="grid grid-cols-2 gap-3">
                <Link href="/login" className="btn ghost lg w-full" onClick={() => setOpen(false)}>
                  Log in
                </Link>
                <Link href="/register" className="btn gold lg w-full" onClick={() => setOpen(false)}>
                  Start free <I.arrow width={16} />
                </Link>
              </div>
              {(SUPPORT_EMAIL || SUPPORT_WHATSAPP) && (
                <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 pt-2 text-[13px] text-muted">
                  {SUPPORT_EMAIL && (
                    <a href={`mailto:${SUPPORT_EMAIL}`} className="inline-flex items-center gap-1.5 hover:text-ink">
                      <I.mail width={14} height={14} /> {SUPPORT_EMAIL}
                    </a>
                  )}
                  {SUPPORT_WHATSAPP && (
                    <a href={`https://wa.me/${SUPPORT_WHATSAPP}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-ink">
                      <I.whatsapp width={14} height={14} /> WhatsApp
                    </a>
                  )}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
