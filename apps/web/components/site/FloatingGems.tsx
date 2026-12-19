'use client';
import { useRef } from 'react';
import { gsap, prefersReducedMotion, useGSAP } from '@/components/motion/gsap';
import { gemSrc } from '@/components/site/gems';

export type FloatGem = {
  id: string;
  /** position inside the parent, in % (left/top) */
  x: number;
  y: number;
  /** rendered width in px */
  size: number;
  /** parallax strength: how far (px) it travels while the section scrolls past; negative moves up */
  depth?: number;
  rotate?: number;
  blur?: boolean;
  /** hide below this many px of viewport width (keeps phones uncluttered) */
  hideBelow?: number;
};

/**
 * Decorative diamonds scattered over a section. GSAP gives each one a slow idle drift and a scroll-linked
 * parallax (ScrollTrigger scrub), so near stones move more than far ones. The parent must be `relative`.
 */
export default function FloatingGems({ gems, className = '' }: { gems: FloatGem[]; className?: string }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const items = gsap.utils.toArray<HTMLElement>('[data-gem]');
      gsap.fromTo(items, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 1.4, ease: 'expo.out', stagger: 0.08, delay: 0.3 });
      if (prefersReducedMotion()) return;
      items.forEach((el, i) => {
        const depth = Number(el.dataset.depth ?? 60);
        // idle drift on the inner image, so it never fights the parallax transform on the wrapper
        gsap.to(el.firstElementChild, { y: -10 - (i % 3) * 4, rotation: (i % 2 ? -1 : 1) * 6, duration: 3.6 + (i % 4) * 0.7, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        gsap.to(el, {
          y: -depth,
          rotation: (i % 2 ? -1 : 1) * 14,
          ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
        });
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {gems.map((g, i) => (
        <div
          key={i}
          data-gem
          data-depth={g.depth ?? 60}
          className={`absolute opacity-0 ${g.hideBelow === 640 ? 'max-sm:hidden' : g.hideBelow === 1024 ? 'max-lg:hidden' : ''}`}
          style={{ left: `${g.x}%`, top: `${g.y}%`, width: g.size, rotate: `${g.rotate ?? 0}deg` }}
        >
          <img
            src={gemSrc(g.id, g.size <= 120)}
            alt=""
            width={g.size}
            height={g.size}
            loading="lazy"
            decoding="async"
            className={`block h-auto w-full drop-shadow-[0_18px_24px_rgba(60,40,10,0.22)] ${g.blur ? 'blur-[2px] opacity-70' : ''}`}
          />
        </div>
      ))}
    </div>
  );
}
