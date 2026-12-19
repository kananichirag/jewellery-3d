'use client';
import { motion, useScroll, useTransform } from 'motion/react';
import { useEffect, useRef } from 'react';

/**
 * Scroll-linked section transitions in the Framer style. Everything is tied to the scroll position (not one-shot), so
 * it plays forwards and backwards with the (Lenis-smoothed) scroll. Each section picks its own `enter` and `exit`, so
 * the page doesn't repeat one effect.
 *
 * Ivory sections (transforms; never wrap a GSAP pin in these, a transformed ancestor breaks `position: fixed`):
 *   enter: rise | zoom | tilt | slide-left (comes in from the right) | slide-right (from the left) | none
 *   exit:  recede | lift | tilt-back | slide | fade | none
 * Dark panels (`panel`; only clip-path changes, so sticky stages and pins inside keep working):
 *   enter: case (a rounded display case that opens to full bleed) | circle (a growing circular reveal)
 *   exit:  case (closes back into a card) | curtain (the bottom edge lifts away)
 *
 * Reduced motion: everything is identity. The first render is the same on the server and in the browser either way
 * (the preference is read after mount), so there is no hydration mismatch.
 */
export type SceneEnter = 'rise' | 'zoom' | 'tilt' | 'slide-left' | 'slide-right' | 'none' | 'case' | 'circle';
export type SceneExit = 'recede' | 'lift' | 'tilt-back' | 'slide' | 'fade' | 'none' | 'case' | 'curtain';

export function Scene({
  children,
  panel = false,
  enter = panel ? 'case' : 'rise',
  exit = panel ? 'case' : 'recede',
  className = '',
}: {
  children: React.ReactNode;
  panel?: boolean;
  enter?: SceneEnter;
  exit?: SceneExit;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const still = useRef(false);
  const narrow = useRef(false);
  useEffect(() => {
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const nm = window.matchMedia('(max-width: 767px)');
    const set = () => {
      still.current = rm.matches;
      narrow.current = nm.matches;
    };
    set();
    rm.addEventListener('change', set);
    nm.addEventListener('change', set);
    return () => {
      rm.removeEventListener('change', set);
      nm.removeEventListener('change', set);
    };
  }, []);

  const { scrollYProgress: inP } = useScroll({ target: ref, offset: ['start end', 'start start'] });
  const { scrollYProgress: outP } = useScroll({ target: ref, offset: ['end end', 'end start'] });
  /** 1 → 0 as the section arrives; 0 → 1 as it leaves */
  const e = () => (still.current ? 0 : 1 - ease(clamp(inP.get() / 0.8)));
  const l = () => (still.current ? 0 : ease(clamp((outP.get() - 0.1) / 0.9)));
  const k = () => (narrow.current ? 0.5 : 1); // gentler on phones

  // ── dark panels ──
  const clipPath = useTransform(() => {
    const a = e();
    const b = l();
    const max = narrow.current ? 2.5 : 3.5;
    if (b > 0) {
      if (exit === 'curtain') return `inset(0% 0% ${(b * 38).toFixed(2)}% 0% round 0px 0px ${(b * 60).toFixed(1)}px ${(b * 60).toFixed(1)}px)`;
      return `inset(0px ${(b * max).toFixed(3)}vw 0px ${(b * max).toFixed(3)}vw round ${(b * 44).toFixed(1)}px)`;
    }
    if (enter === 'circle') return a > 0 ? `circle(${(150 - a * 125).toFixed(2)}% at 50% 45%)` : 'none';
    return `inset(0px ${(a * max).toFixed(3)}vw 0px ${(a * max).toFixed(3)}vw round ${(a * 44).toFixed(1)}px)`;
  });

  // ── ivory sections ──
  const x = useTransform(() => {
    const a = e();
    const b = l();
    let v = 0;
    if (enter === 'slide-left') v += a * 90;
    if (enter === 'slide-right') v -= a * 90;
    if (exit === 'slide') v -= b * 70;
    return v * k();
  });
  const y = useTransform(() => {
    const a = e();
    const b = l();
    let v = 0;
    if (enter === 'rise' || enter === 'tilt') v += a * 60;
    if (exit === 'lift') v -= b * 140;
    return v * k();
  });
  const scale = useTransform(() => {
    const a = e();
    const b = l();
    let v = 1;
    if (enter === 'zoom') v -= a * 0.12 * k();
    if (exit === 'recede') v -= b * 0.07 * k();
    return v;
  });
  const rotateX = useTransform(() => {
    const a = e();
    const b = l();
    let v = 0;
    if (enter === 'tilt') v += a * 16;
    if (exit === 'tilt-back') v -= b * 12;
    return v * k();
  });
  const opacity = useTransform(() => {
    const a = e();
    const b = l();
    let v = 1;
    if (enter === 'zoom' || enter === 'slide-left' || enter === 'slide-right') v -= a * 0.7;
    if (exit !== 'none') v -= clamp((b - 0.15) / 0.85) * (exit === 'fade' || exit === 'lift' ? 0.85 : 0.6);
    return Math.max(0, v);
  });

  if (panel)
    return (
      <motion.div ref={ref} className={`relative ${className}`} style={{ clipPath }}>
        {children}
      </motion.div>
    );
  return (
    <motion.div
      ref={ref}
      className={`relative ${exit === 'tilt-back' ? 'origin-top' : 'origin-bottom'} ${className}`}
      style={{ x, y, scale, rotateX, opacity, transformPerspective: 1400 }}
    >
      {children}
    </motion.div>
  );
}

const clamp = (v: number) => Math.min(1, Math.max(0, v));
/** ease-out cubic */
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
