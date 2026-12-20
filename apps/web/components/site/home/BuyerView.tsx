'use client';
import { motion } from 'motion/react';
import { I } from '@/components/Icons';
import { Reveal, Stagger, StaggerItem } from '@/components/motion/Reveal';
import { BUYER_POINTS } from '@/components/site/content';
import { Phone, SectionHead, gold, IconBadge } from '@/components/site/ui';

const ICONS = [I.orbit, I.palette, I.tag, I.whatsapp];

/** "What your buyer sees": the real buyer screen in a phone frame, with floating callouts, and four promises. */
export default function BuyerView() {
  return (
    <section id="buyer-view" className="relative overflow-hidden bg-surface-2/60 py-[clamp(80px,10vw,140px)]">
      <div className="wrap grid items-center gap-16 lg:grid-cols-[0.9fr_1.1fr] lg:gap-24">
        <Reveal y={50} className="relative order-2 mx-auto w-full max-w-[420px] lg:order-1">
          <div aria-hidden className="absolute inset-[8%] -z-0 rounded-full bg-[radial-gradient(closest-side,rgba(148,112,47,0.22),transparent)] blur-2xl" />
          <Phone src="/showcase/buyer-view.jpg" alt="The buyer's view on a phone: a yellow gold halo ring with a price, metal choices and a WhatsApp button" />
          {[
            { t: 'Live 3D', icon: I.orbit, cls: 'top-[14%] -left-2 sm:-left-8', d: 0 },
            { t: 'No app, no login', icon: I.eye, cls: 'top-[46%] -right-2 sm:-right-10', d: 0.6 },
            { t: 'WhatsApp enquiry', icon: I.whatsapp, cls: 'bottom-[12%] -left-2 sm:-left-12', d: 1.2 },
          ].map((c) => (
            <motion.span
              key={c.t}
              className={`absolute z-10 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-2 text-[12.5px] font-medium shadow-lift ${c.cls}`}
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut', delay: c.d }}
            >
              <c.icon width={15} className="text-gold" /> {c.t}
            </motion.span>
          ))}
        </Reveal>

        <div className="order-1 grid gap-10 lg:order-2">
          <SectionHead eyebrow="What your buyer sees" title={['A private showroom,', gold('in one link.')]} lede="No app, no login, no clutter. Your piece on a clean white stage, with your name, your price and a direct line to you." />
          <Stagger as="ul" className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2">
            {BUYER_POINTS.map((p, i) => {
              const Ico = ICONS[i];
              return (
                <StaggerItem as="li" key={p.t} className="grid gap-3 rounded-[22px] border border-line bg-surface p-5 transition-shadow duration-500 hover:shadow-lift">
                  <IconBadge icon={Ico} />
                  <b className="font-serif text-[21px] font-display">{p.t}</b>
                  <span className="text-[14px] leading-relaxed text-muted">{p.d}</span>
                </StaggerItem>
              );
            })}
          </Stagger>
        </div>
      </div>
    </section>
  );
}
