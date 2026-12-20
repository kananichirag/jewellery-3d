'use client';
import { animate, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { METALS, STONES } from '@j3d/shared';
import { I } from '@/components/Icons';
import { Stagger, StaggerItem } from '@/components/motion/Reveal';
import { FORMATS } from '@/components/site/content';
import { gemSrc } from '@/components/site/gems';
import { IconBadge } from '@/components/site/ui';

/** Counts up from 0 the first time it scrolls into view. */
function Count({ to, suffix = '' }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '0px 0px -10% 0px' });
  const reduce = useReducedMotion();
  // always start at 0 so the server and client render the same text; the effect jumps straight to `to` under reduced motion
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView || reduce) return void setV(to);
    const c = animate(0, to, { duration: 1.8, ease: [0.22, 1, 0.36, 1], onUpdate: (n) => setV(Math.round(n)) });
    return () => c.stop();
  }, [inView, reduce, to]);
  return (
    <span ref={ref}>
      {v}
      {suffix}
    </span>
  );
}

const METAL_IDS = METALS.map((m) => m.id);
const STONE_IDS = STONES.map((s) => s.id);
const FILE_TYPES = ['GLB', 'GLTF', 'STL', 'OBJ', '3DM'];

const num = 'm-0 font-serif leading-none font-display tracking-[-0.03em] [font-variant-numeric:proportional-nums_lining-nums]';
const card = 'relative grid overflow-hidden rounded-[28px] border border-line bg-surface p-6 shadow-soft sm:p-7';

/** Round material photo tile (public/materials), overlapping its neighbour. */
const Tile = ({ id, i }: { id: string; i: number }) => (
  <img
    src={`/materials/${id}-sm.webp`}
    alt=""
    width={160}
    height={160}
    loading="lazy"
    className="-ml-2.5 h-11 w-11 rounded-full object-cover ring-2 ring-surface first:ml-0 sm:h-12 sm:w-12"
    style={{ zIndex: 20 - i }}
  />
);

/**
 * "At a glance": a bento of four facts (all true today), each with its own small visual, followed by the endless
 * strip of accepted CAD formats.
 */
export default function Stats() {
  return (
    <section aria-label="At a glance" className="relative pt-6 pb-16 md:pt-10 md:pb-24">
      <div className="wrap">
        <Stagger as="dl" className="m-0 grid gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:grid-rows-[auto_auto] lg:gap-4">
          {/* 360° — dark feature card */}
          <StaggerItem className={`${card} theme-dark min-h-[260px] content-between border-transparent bg-[#0c0c0e] text-ink sm:row-span-2 lg:col-span-5 lg:row-span-2 lg:min-h-[380px]`}>
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_50%_at_72%_40%,rgba(212,178,122,0.2),transparent)]" />
            <div aria-hidden className="pointer-events-none absolute top-1/2 right-[-12%] h-[78%] -translate-y-[58%] sm:right-[-6%]">
              <svg viewBox="0 0 200 200" className="h-full w-auto animate-[spin_26s_linear_infinite] motion-reduce:animate-none">
                <ellipse cx="100" cy="100" rx="94" ry="94" fill="none" stroke="rgba(212,178,122,0.28)" strokeWidth="0.6" />
                <ellipse cx="100" cy="100" rx="94" ry="30" fill="none" stroke="rgba(212,178,122,0.4)" strokeWidth="0.8" />
                <ellipse cx="100" cy="100" rx="30" ry="94" fill="none" stroke="rgba(212,178,122,0.18)" strokeWidth="0.6" />
                <circle cx="194" cy="100" r="2.6" fill="#f1dcab" />
              </svg>
              <img src={gemSrc('round')} alt="" width={512} height={512} className="absolute inset-[24%] h-[52%] w-[52%] animate-float object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.6)] motion-reduce:animate-none" />
            </div>
            <span className="relative eyebrow-line">Live 3D</span>
            <div className="relative grid gap-3">
              <dd className={`${num} text-[clamp(64px,8vw,112px)] text-gold-grad`}><Count to={360} suffix="°" /></dd>
              <dt className="max-w-[16rem] text-[14px] leading-relaxed text-ink-2">Turn, tilt and zoom every piece on any phone. No app, no login.</dt>
            </div>
          </StaggerItem>

          {/* 5 + 6 — material photos */}
          <StaggerItem className={`${card} content-between gap-6 lg:col-span-7`}>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
              <div className="flex">{METAL_IDS.map((id, i) => <Tile key={id} id={id} i={i} />)}</div>
              <span className="h-8 w-px bg-line-strong" aria-hidden />
              <div className="flex">{STONE_IDS.map((id, i) => <Tile key={id} id={id} i={i} />)}</div>
            </div>
            <div className="grid gap-2 sm:grid-cols-[auto_1fr] sm:items-end sm:gap-6">
              <dd className={`${num} text-[clamp(44px,5vw,64px)] text-gold-grad`}><Count to={METALS.length} /> + <Count to={STONES.length} /></dd>
              <dt className="text-[13.5px] leading-snug text-muted">{METALS.length} metals and {STONES.length} gemstones, each tuned to real optics. Buyers switch between the ones you allow.</dt>
            </div>
          </StaggerItem>

          {/* 5 formats — file tags */}
          <StaggerItem className={`${card} content-between gap-6 lg:col-span-4`}>
            <div className="flex flex-wrap gap-1.5" aria-hidden>
              {FILE_TYPES.map((t) => (
                <span key={t} className="relative rounded-md border border-line-strong bg-bg px-2.5 pt-2 pb-1.5 text-[11px] font-semibold tracking-[0.12em] text-ink-2 [clip-path:polygon(0_0,calc(100%-8px)_0,100%_8px,100%_100%,0_100%)]">
                  {t}
                </span>
              ))}
            </div>
            <div className="grid gap-2">
              <dd className={`${num} text-[clamp(44px,5vw,64px)] text-gold-grad`}><Count to={5} /></dd>
              <dt className="text-[13.5px] leading-snug text-muted">CAD formats in. Units, parts and stones sorted for you.</dt>
            </div>
          </StaggerItem>

          {/* 256-bit — sealed file */}
          <StaggerItem className={`${card} content-between gap-6 lg:col-span-3`}>
            <div className="flex items-center gap-3">
              <IconBadge icon={I.lock} />
              <span aria-hidden className="flex gap-1">
                {Array.from({ length: 6 }, (_, i) => (
                  <span key={i} className="h-1.5 w-1.5 rounded-full bg-gold/60 animate-twinkle motion-reduce:animate-none" style={{ animationDelay: `${i * 0.18}s` }} />
                ))}
              </span>
            </div>
            <div className="grid gap-2">
              <dd className={`${num} text-[clamp(40px,4.4vw,56px)] text-gold-grad`}><Count to={256} />-bit</dd>
              <dt className="text-[13.5px] leading-snug text-muted">AES encryption, with a key for every file.</dt>
            </div>
          </StaggerItem>
        </Stagger>
      </div>

      <div className="mt-14 flex items-center gap-6 md:mt-20">
        <span className="hidden shrink-0 pl-[max(var(--gutter),calc((100vw-1200px)/2+var(--gutter)))] text-[11px] font-semibold tracking-[0.28em] text-muted uppercase md:block">Works with</span>
        <div className="relative min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
          <div className="flex w-max animate-marquee hover:[animation-play-state:paused] motion-reduce:animate-none">
            {[0, 1].map((n) => (
              <ul key={n} aria-hidden={n === 1} className="m-0 flex list-none gap-3 p-0 pr-3">
                {FORMATS.map((f) => (
                  <li key={f} className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-[13px] whitespace-nowrap text-ink-2">
                    <I.gem width={14} className="text-gold" /> {f}
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
