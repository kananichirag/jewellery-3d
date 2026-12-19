'use client';
import Link from 'next/link';
import { useRef } from 'react';
import { I } from '@/components/Icons';
import { Stagger, StaggerItem } from '@/components/motion/Reveal';
import { gsap, prefersReducedMotion, useGSAP } from '@/components/motion/gsap';
import { PROTECTION_LEVELS } from '@/components/site/content';
import { SectionHead, fire } from '@/components/site/ui';

/** Protection story on black velvet: a spotlit diamond on the left drifts as the page scrolls (GSAP parallax). */
export default function Protection() {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      gsap.fromTo('[data-fire-bg]', { yPercent: -8, scale: 1.1 }, { yPercent: 8, scale: 1, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: true } });
    },
    { scope: root },
  );

  return (
    <section ref={root} id="protection" className="theme-dark relative isolate overflow-hidden bg-[#050506] py-[clamp(90px,12vw,170px)] text-ink">
      <div aria-hidden data-fire-bg className="absolute inset-0 -z-10">
        <img src="/scenes/protect.webp" srcSet="/scenes/protect-960.webp 960w, /scenes/protect.webp 1920w" sizes="100vw" alt="" loading="lazy" decoding="async" className="h-full w-full object-cover object-[30%_center] max-lg:object-[38%_center]" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,transparent_0%,transparent_38%,rgba(5,5,6,0.7)_58%,#050506_78%)] max-lg:bg-[linear-gradient(180deg,rgba(5,5,6,0.25),rgba(5,5,6,0.85)_45%,#050506_65%)]" />
      </div>

      <div className="wrap grid gap-12 lg:grid-cols-[1fr_1fr]">
        <div className="hidden lg:block" />
        <div className="grid gap-10">
          <SectionHead eyebrow="Design protection" title={['Your production file', fire('never leaves'), 'our server.']} lede="Every design is encrypted with its own key. Buyers get the view and never a download, and each account's copies carry an invisible watermark, so a leak can be traced." />
          <Stagger as="ol" className="m-0 grid list-none gap-3 p-0">
            {PROTECTION_LEVELS.map((l, i) => (
              <StaggerItem as="li" key={l.t} className="grid grid-cols-[auto_1fr] items-start gap-4 rounded-[22px] border border-line bg-white/[0.03] p-5 backdrop-blur-sm">
                <span className="grid h-10 w-10 place-items-center rounded-full border border-gold/40 font-serif text-[18px] text-gold-hi">{i + 1}</span>
                <span className="grid gap-1.5">
                  <span className="flex flex-wrap items-center gap-2">
                    <b className="font-medium">{l.t}</b>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold tracking-[0.1em] uppercase ${i === 0 ? 'bg-ok/15 text-ok' : 'border border-line-strong text-muted'}`}>{l.status}</span>
                  </span>
                  <span className="text-[14px] leading-relaxed text-muted">{l.d}</span>
                </span>
              </StaggerItem>
            ))}
          </Stagger>
          <Link href="/security" className="group inline-flex w-fit items-center gap-2 text-[14px] font-medium text-gold-hi">
            <I.shield width={17} /> How we protect your designs
            <I.arrow width={16} className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  );
}
