'use client';
import { motion, type HTMLMotionProps, type Variants } from 'motion/react';
import { createElement, type ElementType, type ReactNode } from 'react';

/**
 * Motion primitives for marketing pages. They all animate once, when the element scrolls into view, and
 * MotionProvider turns them into plain fades when the visitor prefers reduced motion.
 */

const EASE = [0.22, 1, 0.36, 1] as const;

/** Fade, de-blur and rise into view (the Framer "appear" effect). */
export function Reveal({ delay = 0, y = 24, className, children, ...rest }: { delay?: number; y?: number } & HTMLMotionProps<'div'>) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y, filter: 'blur(10px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)', transitionEnd: { filter: 'none' } }}
      viewport={{ once: true, margin: '0px 0px -12% 0px' }}
      transition={{ duration: 1, delay, ease: EASE }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

const group: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } } };
// The blur is dropped at the end (filter: none) so no lasting filter turns the item into a containing block.
const child: Variants = {
  hidden: { opacity: 0, y: 26, filter: 'blur(8px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transitionEnd: { filter: 'none' }, transition: { duration: 0.9, ease: EASE } },
};

/** A container whose <StaggerItem> children enter one after another. */
export function Stagger({ className, children, as = 'div', ...rest }: { as?: 'div' | 'ul' | 'ol' | 'dl' } & HTMLMotionProps<'div'>) {
  const Comp = motion[as] as typeof motion.div;
  return (
    <Comp className={className} variants={group} initial="hidden" whileInView="show" viewport={{ once: true, margin: '0px 0px -10% 0px' }} {...rest}>
      {children}
    </Comp>
  );
}

export function StaggerItem({ className, children, as = 'div', ...rest }: { as?: 'div' | 'li' | 'article' } & HTMLMotionProps<'div'>) {
  const Comp = motion[as] as typeof motion.div;
  return (
    <Comp className={className} variants={child} {...rest}>
      {children}
    </Comp>
  );
}

/**
 * Heading whose words rise out of a mask, one after another. `parts` lets a phrase carry its own class
 * (e.g. italic gold), while staying one accessible heading for screen readers.
 */
export function WordReveal({
  as = 'h2',
  parts,
  className,
  delay = 0,
  immediate = false,
}: {
  as?: ElementType;
  parts: (string | { text: string; className?: string; br?: boolean })[];
  className?: string;
  delay?: number;
  /** animate on mount (hero) instead of on scroll-in */
  immediate?: boolean;
}) {
  const items = parts.map((p) => (typeof p === 'string' ? { text: p, className: undefined, br: false } : { br: false, ...p }));
  const label = items.map((p) => p.text).join(' ');
  let i = 0;
  const words = items.flatMap((p, pi) => {
    const ws = p.text.split(' ').filter(Boolean).map((w, wi) => {
      const n = i++;
      return (
        <span key={`${pi}-${wi}`} className="inline-block overflow-hidden pb-[0.12em] -mb-[0.12em] align-top">
          <motion.span
            className={`inline-block will-change-transform ${p.className ?? ''}`}
            variants={{ hidden: { y: '110%' }, show: { y: '0%', transition: { duration: 1, ease: EASE, delay: delay + n * 0.06 } } }}
          >
            {w}
          </motion.span>
          {'\u00a0'}
        </span>
      );
    });
    return p.br ? [...ws, <br key={`br-${pi}`} />] : ws;
  });
  const motionProps = immediate
    ? { initial: 'hidden', animate: 'show' }
    : { initial: 'hidden', whileInView: 'show', viewport: { once: true, margin: '0px 0px -10% 0px' } };
  return createElement(
    as,
    { className, 'aria-label': label },
    <motion.span aria-hidden className="block" {...motionProps}>
      {words}
    </motion.span>,
  );
}

export type { ReactNode };
