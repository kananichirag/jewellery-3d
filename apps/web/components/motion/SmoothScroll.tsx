'use client';
import Lenis from 'lenis';
import { useEffect } from 'react';
import { gsap, ScrollTrigger } from './gsap';

/**
 * Framer-style inertial scrolling for the public pages (Lenis), driven by GSAP's ticker so ScrollTrigger pins,
 * scrubs and Motion's useScroll all read the same, smoothed position.
 *
 * - Wheel and trackpad are smoothed; touch keeps the phone's own native momentum (Lenis leaves it alone by default).
 * - Visitors who ask for reduced motion get plain native scrolling (respectReducedMotion).
 * - Nested scrollers (menu sheet, horizontal rows, code blocks) scroll natively (allowNestedScroll).
 * - The open mobile menu pauses it (SiteNav calls getLenis()?.stop() / start()).
 * - Same-page `#anchor` links glide to their target, below the sticky header.
 *
 * The app, studio and admin are not wrapped: their panels scroll on their own and must keep native behaviour.
 */
let current: Lenis | null = null;
/** The page's Lenis instance, if smooth scrolling is active (for scripted scrolls such as the header's menu links). */
export const getLenis = () => current;

/** Ease-in-out (cubic): a gentle start and a soft landing, for long scripted glides. */
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * Scroll to an element: smoothly through Lenis when it runs, natively otherwise.
 * `slow`: an unhurried glide whose length follows the distance (1.6 s – 3.2 s), used after a page change.
 */
export function scrollToTarget(target: HTMLElement, { slow = false }: { slow?: boolean } = {}) {
  if (current) {
    const top = Math.max(0, layoutTop(target) - 88);
    current.start();
    if (slow) {
      const duration = Math.min(3.2, Math.max(1.6, Math.abs(top - current.scroll) / 2600));
      current.scrollTo(top, { duration, easing: inOut });
    } else current.scrollTo(top, { duration: 1.4 });
  }
  else {
    // Native scrolling (reduced motion, or before Lenis starts): same offset below the sticky header.
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: Math.max(0, layoutTop(target) - 88), behavior: reduce ? 'auto' : 'smooth' });
  }
}

/**
 * Document top of an element from offsetTop, which ignores transforms. Sections sit in <Scene> wrappers that are
 * translated while off screen, so getBoundingClientRect would aim the scroll a few dozen pixels off.
 */
function layoutTop(el: HTMLElement) {
  let y = 0;
  for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
  return y;
}

export function SmoothScroll() {
  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.085,
      wheelMultiplier: 0.95,
      anchors: { offset: -88, duration: 1.4 },
      allowNestedScroll: true,
      stopInertiaOnNavigate: true,
    });
    current = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
      if (current === lenis) current = null;
    };
  }, []);
  return null;
}
