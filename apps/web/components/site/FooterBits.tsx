'use client';
import { motion } from 'motion/react';
import { I } from '@/components/Icons';
import { getLenis } from '@/components/motion/SmoothScroll';

const EASE = [0.22, 1, 0.36, 1] as const;

/** The brand name set huge at the foot of every page; its letters rise one after another as it scrolls in, and lift on hover. */
export function FooterWordmark({ text }: { text: string }) {
  return (
    <motion.p
      aria-hidden
      className="m-0 flex select-none justify-center overflow-hidden pt-[0.12em] font-serif text-[clamp(52px,16.5vw,236px)] leading-[0.86] font-display tracking-[0.06em]"
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '0px 0px -8% 0px' }}
    >
      {[...text.toUpperCase()].map((ch, i) => (
        <motion.span
          key={i}
          className="inline-block bg-[linear-gradient(180deg,#f3e0b3_0%,#d4b27a_42%,rgba(154,119,64,0.25)_100%)] bg-clip-text text-transparent"
          variants={{ hidden: { y: '100%', opacity: 0 }, show: { y: '0%', opacity: 1, transition: { duration: 1.1, ease: EASE, delay: i * 0.06 } } }}
          whileHover={{ y: '-7%', transition: { type: 'spring', stiffness: 380, damping: 18 } }}
        >
          {ch}
        </motion.span>
      ))}
    </motion.p>
  );
}

/** "Back to top": glides up through Lenis when smooth scrolling is on, natively otherwise. */
export function BackToTop() {
  return (
    <button
      type="button"
      onClick={() => {
        const lenis = getLenis();
        if (lenis) lenis.scrollTo(0, { duration: 1.6 });
        else window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      className="group inline-flex items-center gap-2.5 text-[12.5px] font-medium tracking-[0.04em] text-ink-2 transition-colors hover:text-ink"
    >
      Back to top
      <span className="grid h-8 w-8 place-items-center rounded-full border border-line-strong transition-colors group-hover:border-gold group-hover:text-gold">
        <I.arrow width={14} height={14} className="-rotate-90 transition-transform duration-300 group-hover:-translate-y-0.5" />
      </span>
    </button>
  );
}
