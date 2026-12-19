'use client';
import Link from 'next/link';
import { useRef } from 'react';
import { I } from '@/components/Icons';
import { gsap, prefersReducedMotion, useGSAP } from '@/components/motion/gsap';
import { gemSrc } from '@/components/site/gems';
import { SectionHead, fire } from '@/components/site/ui';

const BURST = [
  { id: 'round', x: -38, y: -30, s: 84, r: -14 },
  { id: 'pear', x: 40, y: -34, s: 72, r: 22 },
  { id: 'emerald', x: -44, y: 26, s: 66, r: 10 },
  { id: 'heart', x: 42, y: 30, s: 64, r: -18 },
  { id: 'marquise', x: -18, y: -44, s: 46, r: 40 },
  { id: 'cushion', x: 20, y: 44, s: 50, r: -6 },
];

/**
 * Closing call to action. When it scrolls in, GSAP bursts six cut diamonds out from behind the headline;
 * they then drift with the scroll.
 */
export default function FinalCta({ title = ['Put your next design', fire("in your buyer's hands.")], lede = 'Your first five designs are free. Setup takes about a minute.' }: { title?: Parameters<typeof SectionHead>[0]['title']; lede?: string }) {
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const gems = gsap.utils.toArray<HTMLElement>('[data-burst]');
      if (prefersReducedMotion()) return void gsap.set(gems, { xPercent: -50, yPercent: -50, x: (i) => `${BURST[i].x}vw`, y: (i) => `${BURST[i].y}vh`, rotate: (i) => BURST[i].r, opacity: 1 });
      gsap.fromTo(
        gems,
        { xPercent: -50, yPercent: -50, x: 0, y: 0, scale: 0.2, opacity: 0, rotate: 0 },
        {
          x: (i) => `${BURST[i].x}vw`,
          y: (i) => `${BURST[i].y}vh`,
          scale: 1,
          opacity: 1,
          rotate: (i) => BURST[i].r,
          duration: 1.6,
          ease: 'expo.out',
          stagger: 0.06,
          scrollTrigger: { trigger: root.current, start: 'top 70%' },
        },
      );
      gsap.to('[data-burst-wrap]', { y: -40, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: true } });
    },
    { scope: root },
  );

  return (
    <section ref={root} className="px-3 pb-3 sm:px-5 sm:pb-5">
      <div className="theme-dark relative isolate grid min-h-[min(80vh,720px)] place-items-center overflow-hidden rounded-[32px] bg-[#0b0b0d] px-6 py-24 text-center text-ink sm:rounded-[44px]">
        <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(45%_45%_at_50%_50%,rgba(212,178,122,0.2),transparent_70%)]" />
        <div aria-hidden data-burst-wrap className="pointer-events-none absolute inset-0 -z-10 max-sm:opacity-60">
          {BURST.map((g) => (
            <img key={g.id} data-burst src={gemSrc(g.id, true)} alt="" width={g.s} height={g.s} loading="lazy" className="absolute top-1/2 left-1/2 opacity-0 drop-shadow-[0_20px_30px_rgba(0,0,0,0.6)]" style={{ width: g.s }} />
          ))}
        </div>
        <div className="grid justify-items-center gap-8">
          <SectionHead center eyebrow="Ready when you are" title={title} lede={lede} />
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/register" className="btn gold lg">Create your free account <I.arrow width={16} /></Link>
            <Link href="/contact" className="btn ghost lg">Talk to us</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
