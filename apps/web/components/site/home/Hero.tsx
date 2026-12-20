'use client';
import { motion } from 'motion/react';
import Link from 'next/link';
import { useRef } from 'react';
import { I } from '@/components/Icons';
import { Reveal, WordReveal } from '@/components/motion/Reveal';
import { gsap, prefersReducedMotion, useGSAP } from '@/components/motion/gsap';
import FloatingGems from '@/components/site/FloatingGems';

/**
 * Home hero: a full-bleed editorial photograph (solitaire on ivory silk) with the promise on the empty left side.
 * GSAP: the photo settles in with a slow zoom-out, then drifts and fades as the visitor scrolls (parallax).
 * Below 1024px the photo becomes a framed image under the copy, so text never sits on the ring.
 */
export default function Hero() {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.fromTo('[data-hero-img]', { scale: 1.12 }, { scale: 1, duration: 2.4, ease: 'expo.out' });
      if (prefersReducedMotion()) return;
      gsap.to('[data-hero-bg]', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('[data-hero-copy]', { y: -60, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: root.current, start: 'center center', end: 'bottom top', scrub: true } });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="relative isolate -mt-[68px] overflow-hidden pt-[68px] lg:-mt-[76px] lg:pt-[76px]">
      {/* desktop / tablet: full-bleed photograph */}
      <div data-hero-bg aria-hidden className="absolute inset-0 -z-10 hidden lg:block">
        <img
          data-hero-img
          src="/scenes/hero-ivory.webp"
          srcSet="/scenes/hero-ivory-960.webp 960w, /scenes/hero-ivory.webp 1920w"
          sizes="100vw"
          alt=""
          fetchPriority="high"
          decoding="async"
          className="h-full w-full object-cover object-[68%_center]"
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,var(--bg)_0%,rgba(248,245,239,0.92)_30%,rgba(248,245,239,0.35)_55%,transparent_75%)]" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-bg to-transparent" />
      </div>

      <FloatingGems
        className="hidden lg:block"
        gems={[
          { id: 'pear', x: 86, y: 14, size: 96, depth: 140, rotate: -18 },
          { id: 'emerald', x: 48, y: 74, size: 70, depth: 90, rotate: 12, blur: true, hideBelow: 1024 },
          { id: 'round', x: 90, y: 70, size: 62, depth: 200, rotate: 8 },
          { id: 'marquise', x: 58, y: 10, size: 54, depth: 60, rotate: 30, blur: true, hideBelow: 1024 },
        ]}
      />

      <div className="wrap grid items-center pt-12 pb-10 md:pt-16 lg:min-h-[calc(100svh-76px)] lg:py-20">
        <div data-hero-copy className="grid max-w-[620px] gap-7">
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1 }}
            className="inline-flex w-fit items-center gap-2.5 rounded-full border border-line-strong bg-surface/70 py-1.5 pr-4 pl-2 text-[12.5px] text-ink-2 shadow-soft backdrop-blur"
          >
            <span className="relative grid h-5 w-5 place-items-center rounded-full bg-[#16120c] text-[#f1dcab]">
              <I.orbit width={12} height={12} />
            </span>
            CAD in. Live 360° out. In about a minute.
          </motion.span>

          <WordReveal
            as="h1"
            immediate
            delay={0.15}
            className="m-0 font-serif text-[clamp(42px,6.2vw,86px)] leading-[1] font-display tracking-[-0.025em]"
            parts={[{ text: 'Every design,', br: true }, { text: 'in brilliant', className: 'italic text-gold-grad' }, '360°.']}
          />

          <Reveal delay={0.55} y={16}>
            <p className="m-0 max-w-[520px] text-[clamp(16px,1.5vw,18.5px)] leading-relaxed text-ink-2">
              Upload your jewellery CAD and share a realistic, spinning 3D view, with sparkling diamonds and real gold, on WhatsApp, a QR card or your website. Before you cast a single piece.
            </p>
          </Reveal>

          <Reveal delay={0.7} y={16} className="flex flex-wrap gap-3">
            <Link href="/register" className="btn gold lg">
              Start free <I.arrow width={16} />
            </Link>
            <Link href="/#live" className="btn dark lg">
              <I.orbit width={17} /> Spin a ring live
            </Link>
          </Reveal>

          <Reveal delay={0.85} y={10} className="flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-muted">
            {[
              [I.shield, 'Encrypted designs'],
              [I.eye, 'No app for buyers'],
              [I.whatsapp, 'WhatsApp-ready'],
            ].map(([Icon, t]) => {
              const Ico = Icon as typeof I.shield;
              return (
                <span key={t as string} className="inline-flex items-center gap-2">
                  <Ico width={16} className="text-gold" /> {t as string}
                </span>
              );
            })}
          </Reveal>
        </div>
      </div>

      {/* phones: the photograph as a framed image under the copy */}
      <Reveal delay={0.4} className="wrap -mt-4 pb-12 lg:hidden">
        <div className="relative overflow-hidden rounded-[28px] shadow-lift">
          <img src="/scenes/hero-ivory-960.webp" alt="A yellow gold solitaire diamond ring standing on ivory silk" width={960} height={540} decoding="async" className="block aspect-[4/3] w-full object-cover object-[64%_center]" />
          <img src="/gems/pear-sm.webp" alt="" aria-hidden width={64} height={64} className="absolute top-4 right-4 w-14 animate-float drop-shadow-lg" />
        </div>
      </Reveal>

      <a href="#how" aria-label="Scroll to how it works" className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-[10.5px] tracking-[0.3em] text-muted uppercase lg:flex">
        Scroll
        <span className="relative h-10 w-px overflow-hidden bg-line-strong">
          <span className="absolute inset-x-0 top-0 h-1/2 animate-scrollcue bg-gold" />
        </span>
      </a>
    </section>
  );
}
