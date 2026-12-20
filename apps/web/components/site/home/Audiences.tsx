'use client';
import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { useState } from 'react';
import { RingBlueprint } from '@/components/Art';
import { I } from '@/components/Icons';
import { Reveal } from '@/components/motion/Reveal';
import { AUDIENCES } from '@/components/site/content';
import { SectionHead, gold } from '@/components/site/ui';

/** "Built for every jewellery business": retail / manufacturers / designers, as animated tabs. */
export default function Audiences() {
  const [tab, setTab] = useState(0);
  const a = AUDIENCES[tab];

  return (
    <section className="relative py-[clamp(80px,10vw,140px)]">
      <div className="wrap">
        <SectionHead center eyebrow="Who it's for" title={['Built for every', gold('jewellery business.')]} lede="From a single showroom to a manufacturer supplying hundreds of retailers, one studio for every design you make." />

        <Reveal delay={0.1} className="mt-12 flex justify-center">
          <div role="tablist" aria-label="Business type" className="flex max-w-full gap-1 overflow-x-auto rounded-full border border-line bg-surface p-1 shadow-soft scrollbar-none">
            {AUDIENCES.map((x, i) => (
              <button
                key={x.id}
                role="tab"
                type="button"
                id={`aud-tab-${x.id}`}
                aria-controls="aud-panel"
                aria-selected={tab === i}
                onClick={() => setTab(i)}
                className={`relative z-10 shrink-0 rounded-full px-4 py-2.5 text-[13.5px] whitespace-nowrap transition-colors sm:px-6 ${tab === i ? 'text-[#f8f5ef]' : 'text-muted hover:text-ink'}`}
              >
                {tab === i && <motion.span layoutId="aud-pill" className="absolute inset-0 -z-10 rounded-full bg-[#16120c]" transition={{ type: 'spring', stiffness: 380, damping: 34 }} />}
                {x.tab}
              </button>
            ))}
          </div>
        </Reveal>

        <div id="aud-panel" role="tabpanel" aria-labelledby={`aud-tab-${a.id}`} className="mt-10 lg:mt-14">
          <AnimatePresence mode="wait">
            <motion.div
              key={a.id}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.5 }}
              className="grid items-center gap-8 overflow-hidden rounded-[32px] border border-line bg-surface p-5 shadow-soft sm:p-8 lg:grid-cols-[1fr_1.05fr] lg:gap-14 lg:p-12"
            >
              <div className="relative order-2 aspect-[4/3] overflow-hidden rounded-[24px] lg:order-1">
                {a.image ? (
                  <img src={a.image} alt="" width={960} height={720} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                ) : (
                  <div className="theme-dark grid h-full place-items-center bg-[radial-gradient(60%_60%_at_50%_45%,rgba(212,178,122,0.16),transparent),#0f0f12] [&_svg]:h-auto [&_svg]:w-[70%]">
                    <RingBlueprint />
                  </div>
                )}
                <img src="/gems/round-sm.webp" alt="" aria-hidden width={80} height={80} className="absolute right-4 bottom-4 w-16 animate-float drop-shadow-xl motion-reduce:animate-none sm:w-20" />
              </div>
              <div className="order-1 grid gap-6 lg:order-2">
                <h3 className="m-0 font-serif text-[clamp(30px,3.4vw,44px)] leading-[1.05] font-display">{a.title}</h3>
                <p className="m-0 text-[15.5px] leading-relaxed text-muted">{a.lede}</p>
                <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2">
                  {a.points.map((p) => (
                    <li key={p.t} className="grid grid-cols-[auto_1fr] gap-3">
                      <span className="mt-0.5 grid h-6 w-6 place-items-center rounded-full bg-[rgba(148,112,47,0.12)] text-gold"><I.check width={13} /></span>
                      <span className="grid gap-1 text-[14px] leading-snug">
                        <b className="font-medium">
                          {p.t}
                          {'soon' in p && p.soon && <span className="ml-2 rounded-full border border-line-strong px-2 py-0.5 align-middle text-[10px] font-semibold tracking-[0.12em] text-muted uppercase">Soon</span>}
                        </b>
                        <span className="text-muted">{p.d}</span>
                      </span>
                    </li>
                  ))}
                </ul>
                <Link href={`/solutions#${a.id}`} className="group inline-flex w-fit items-center gap-2 text-[14px] font-medium text-gold">
                  More for {a.tab.toLowerCase()}
                  <I.arrow width={16} className="transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
