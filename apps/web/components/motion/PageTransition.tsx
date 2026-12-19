'use client';
import { AnimatePresence, motion } from 'motion/react';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useState } from 'react';
import { LogoMark } from '@j3d/ui';
import { BRAND } from '@/lib/config';
import { prefersReducedMotion } from './gsap';
import { scrollToTarget } from './SmoothScroll';

/**
 * Links to a section of the home page (`/#pricing`, `/#faq`…) from anywhere on the public site.
 *
 * - On the home page: glide to the section (below the sticky header).
 * - On another page: an onyx curtain slides up over the page, the home page loads behind it, the curtain lifts
 *   away, then the page glides slowly down to the section. The section id travels in sessionStorage, so the
 *   home page never sees a raw `#hash` (which would make the browser jump there before the animation).
 *
 * One capture-phase click listener covers every such link (header, mobile menu, footer, buttons) and runs before
 * next/link, which leaves a click alone once it is defaultPrevented. Modified clicks (new tab…) are not touched.
 * Reduced motion: no curtain, and the scroll is a plain jump.
 */
const KEY = 'j3d:section';
const EASE = [0.76, 0, 0.24, 1] as const;
const COVER = 0.62; // seconds for the curtain to cover / uncover

type Phase = 'idle' | 'leaving' | 'arriving';

/** Glide to a section. `slow` (after a page change): longer trips take longer, within 1.6 s – 3.2 s. */
function glide(id: string, slow = false) {
  const el = document.getElementById(id);
  if (!el) return;
  document.documentElement.classList.remove('menu-lock');
  requestAnimationFrame(() => {
    scrollToTarget(el, { slow });
    history.replaceState(history.state, '', `#${id}`);
  });
}

export function PageTransition() {
  const router = useRouter();
  const path = usePathname();
  const [phase, setPhase] = useState<Phase>('idle');
  const [target, setTarget] = useState<string | null>(null);

  // Arriving from another page's section link: start covered (before paint), then reveal and glide.
  useLayoutEffect(() => {
    const id = sessionStorage.getItem(KEY);
    if (!id) return;
    sessionStorage.removeItem(KEY);
    // Let Next finish its own scroll-to-top for the new page (and Lenis start) before jumping.
    // (Not cancelled on cleanup: the id is already consumed, and Strict Mode re-runs this effect.)
    if (prefersReducedMotion()) { setTimeout(() => glide(id), 150); return; }
    setTarget(id);
    setPhase('arriving');
  }, []);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a');
      const href = a?.getAttribute('href');
      if (!a || !href?.startsWith('/#') || a.target === '_blank') return;
      const id = href.slice(2);
      if (!id) return;
      e.preventDefault();
      if (path === '/') { glide(id); return; }
      sessionStorage.setItem(KEY, id);
      if (prefersReducedMotion()) { router.push('/'); return; }
      setPhase('leaving');
    }
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [path, router]);

  // Start loading the home page while the curtain is still sliding in.
  useEffect(() => {
    if (phase === 'leaving') router.prefetch('/');
  }, [phase, router]);

  // Arrived: hold the curtain a beat while the page settles, lift it, then glide once it is gone.
  useEffect(() => {
    if (!target) return; // only ever set together with 'arriving'
    const lift = setTimeout(() => setPhase('idle'), 220);
    const go = setTimeout(() => { glide(target, true); setTarget(null); }, 220 + (COVER + 0.12) * 1000 + 60);
    return () => { clearTimeout(lift); clearTimeout(go); };
  }, [target]);

  const covered = phase !== 'idle';

  return (
    <AnimatePresence>
      {covered && (
        <motion.div
          key="curtain"
          aria-hidden
          className="theme-dark fixed inset-0 z-[1100] grid place-items-center bg-bg text-ink"
          // leaving: rises from the bottom. arriving: already covering, then lifts off the top.
          initial={phase === 'leaving' ? { clipPath: 'inset(100% 0% 0% 0%)' } : false}
          animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
          exit={{ clipPath: 'inset(0% 0% 100% 0%)', transition: { duration: COVER, ease: EASE, delay: 0.12 } }}
          transition={{ duration: COVER, ease: EASE }}
          onAnimationComplete={() => { if (phase === 'leaving') router.push('/'); }}
        >
          <motion.div
            className="grid justify-items-center gap-5"
            initial={phase === 'leaving' ? { opacity: 0, y: 24 } : false}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -24, transition: { duration: 0.35, ease: EASE } }}
            transition={{ duration: 0.5, delay: 0.15, ease: EASE }}
          >
            <LogoMark size={52} letter={BRAND} />
            <span className="font-serif text-[15px] tracking-[0.42em] text-ink-2 uppercase">{BRAND}</span>
            <span className="relative h-px w-28 overflow-hidden bg-line">
              <motion.span
                className="absolute inset-0 origin-left bg-fire"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 1.1, ease: EASE }}
              />
            </span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

