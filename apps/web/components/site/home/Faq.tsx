'use client';
import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { useId, useState } from 'react';
import { Reveal } from '@/components/motion/Reveal';
import { FAQS } from '@/components/site/content';
import { SectionHead } from '@/components/site/ui';

/** Questions, as an accessible accordion (button + region) with a Motion height animation. */
export default function Faq({ items = FAQS }: { items?: readonly (readonly [string, string])[] }) {
  const [open, setOpen] = useState<number | null>(0);
  const uid = useId();
  return (
    <section id="faq" className="relative bg-surface-2/60 py-[clamp(80px,10vw,140px)]">
      <div className="wrap grid gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div className="grid content-start gap-6 lg:sticky lg:top-28">
          <SectionHead eyebrow="Questions" title={['Before you', { text: 'upload.', className: 'italic text-gold-grad' }]} />
          <Reveal delay={0.15}>
            <p className="m-0 text-[15px] leading-relaxed text-muted">
              Not sure which file to export? Read the{' '}
              <Link href="/export-guide" className="font-medium text-gold underline decoration-gold/40 underline-offset-4">CAD export guide</Link>, or{' '}
              <Link href="/contact" className="font-medium text-gold underline decoration-gold/40 underline-offset-4">ask us</Link>.
            </p>
          </Reveal>
        </div>
        <Reveal delay={0.1} className="grid gap-3">
          {items.map(([q, a], i) => {
            const on = open === i;
            return (
              <div key={q} className={`rounded-[22px] border bg-surface transition-shadow duration-500 ${on ? 'border-line-strong shadow-soft' : 'border-line'}`}>
                <h3 className="m-0">
                  <button
                    type="button"
                    id={`${uid}-q${i}`}
                    aria-expanded={on}
                    aria-controls={`${uid}-a${i}`}
                    onClick={() => setOpen(on ? null : i)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 rounded-[22px] p-5 text-left font-sans text-[16px] font-medium sm:p-6"
                  >
                    {q}
                    <span aria-hidden className={`relative grid h-8 w-8 shrink-0 place-items-center rounded-full border transition-all duration-500 ${on ? 'rotate-45 border-transparent bg-[#16120c] text-[#f1dcab]' : 'border-line-strong text-gold'}`}>
                      <span className="absolute h-px w-3 bg-current" />
                      <span className="absolute h-3 w-px bg-current" />
                    </span>
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {on && (
                    <motion.div
                      id={`${uid}-a${i}`}
                      role="region"
                      aria-labelledby={`${uid}-q${i}`}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.45 }}
                      className="overflow-hidden"
                    >
                      <p className="m-0 px-5 pb-6 text-[15px] leading-relaxed text-muted sm:px-6">{a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
}
