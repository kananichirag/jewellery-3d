'use client';
import { useRef } from 'react';
import { gsap, prefersReducedMotion, useGSAP } from '@/components/motion/gsap';
import { CUTS, gemSrc } from '@/components/site/gems';
import { SectionHead, gold } from '@/components/site/ui';

/**
 * "Every cut": the ten classic diamond shapes. Desktop: GSAP pins the section and scrolls the row sideways while the
 * page scrolls down, each stone turning a little as it passes. Phones/tablets and reduced motion: a native swipe row.
 */
export default function CutsGallery() {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        const el = track.current!;
        const distance = () => el.scrollWidth - el.parentElement!.clientWidth;
        const tween = gsap.to(el, {
          x: () => -distance(),
          ease: 'none',
          scrollTrigger: { trigger: root.current, pin: true, start: 'top top', end: () => `+=${distance()}`, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1 },
        });
        gsap.utils.toArray<HTMLElement>('[data-cut-img]').forEach((img, i) => {
          gsap.fromTo(img, { rotate: i % 2 ? 14 : -14, y: 20 }, { rotate: i % 2 ? -10 : 10, y: -20, ease: 'none', scrollTrigger: { trigger: img, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
        });
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="cuts" className="relative overflow-hidden py-[clamp(80px,10vw,120px)] lg:motion-safe:flex lg:motion-safe:h-svh lg:motion-safe:flex-col lg:motion-safe:justify-center lg:motion-safe:py-0">
      <div className="wrap flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <SectionHead
          eyebrow="Every cut, every facet"
          title={['Round to radiant,', gold('rendered true.')]}
          lede="Whatever shape your CAD holds, the viewer traces light through every facet with diamond-grade refraction. Here are the ten classics."
        />
        <p className="m-0 hidden shrink-0 items-center gap-3 text-[12px] tracking-[0.24em] text-muted uppercase lg:flex">
          Scroll to browse <span className="h-px w-10 bg-gold" />
        </p>
      </div>

      <div className="mt-12 overflow-x-auto scrollbar-none snap-x snap-mandatory scroll-px-[var(--gutter)] lg:mt-14 lg:motion-safe:snap-none lg:motion-safe:overflow-visible">
        <div ref={track} className="flex w-max gap-4 px-[var(--gutter)] pb-4 will-change-transform sm:gap-5 lg:pl-[max(var(--gutter),calc((100vw-1200px)/2+var(--gutter)))]">
          {CUTS.map((c, i) => (
            <article
              key={c.id}
              className="group relative grid w-[min(76vw,300px)] shrink-0 snap-start content-start gap-4 overflow-hidden rounded-[28px] border border-line bg-surface p-6 shadow-soft transition-shadow duration-500 hover:shadow-lift lg:w-[320px]"
            >
              <div className="flex items-center justify-between text-[11px] tracking-[0.22em] text-muted uppercase">
                <span className="font-serif text-[22px] tracking-normal text-gold">{String(i + 1).padStart(2, '0')}</span>
                <span className="rounded-full border border-line-strong px-2.5 py-1">{c.family}</span>
              </div>
              <div className="relative mx-auto grid aspect-square w-full max-w-[220px] place-items-center">
                <div aria-hidden className="absolute inset-[12%] rounded-full bg-[radial-gradient(closest-side,rgba(148,112,47,0.16),transparent)] transition-transform duration-700 group-hover:scale-125" />
                <img
                  data-cut-img
                  src={gemSrc(c.id)}
                  alt={`${c.name} cut diamond`}
                  width={512}
                  height={512}
                  loading="lazy"
                  decoding="async"
                  className="relative w-[82%] drop-shadow-[0_24px_28px_rgba(60,40,10,0.25)] transition-transform duration-700 ease-lux group-hover:scale-110"
                />
              </div>
              <div className="grid gap-2">
                <h3 className="m-0 font-serif text-[26px] font-display">{c.name}</h3>
                <p className="m-0 text-[14px] leading-relaxed text-muted">{c.note}</p>
              </div>
            </article>
          ))}
          <div aria-hidden className="w-[1px] shrink-0 lg:w-[12vw]" />
        </div>
      </div>
    </section>
  );
}
