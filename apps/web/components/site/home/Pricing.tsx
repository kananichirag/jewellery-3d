import Link from 'next/link';
import { I } from '@/components/Icons';
import { Stagger, StaggerItem } from '@/components/motion/Reveal';
import { PLANS } from '@/components/site/content';
import { SectionHead } from '@/components/site/ui';

/** Plans. The highlighted plan is a dark "vitrine" card; the others are ivory. */
export default function Pricing() {
  return (
    <section id="pricing" className="relative py-[clamp(80px,10vw,140px)]">
      <div className="wrap">
        <SectionHead center eyebrow="Plans" title={['Start free.', { text: 'Upgrade when it sells.', className: 'italic text-gold-grad' }]} lede="Paid plans in ₹, with UPI, are coming soon." />
        <Stagger className="mt-14 grid gap-5 lg:grid-cols-3 lg:items-stretch">
          {PLANS.map((p) => {
            const best = 'best' in p && p.best;
            return (
              <StaggerItem
                key={p.name}
                className={`relative grid content-start gap-6 rounded-[28px] border p-7 transition-transform duration-500 hover:-translate-y-1 sm:p-8 ${
                  best ? 'theme-dark border-transparent bg-[#0e0e11] text-ink shadow-deep lg:-my-4 lg:py-12' : 'border-line bg-surface shadow-soft'
                }`}
              >
                {best && (
                  <>
                    <div aria-hidden className="pointer-events-none absolute inset-x-10 top-0 fire-hairline" />
                    <span className="absolute -top-3 left-8 rounded-full bg-gold-grad px-3 py-1 text-[10.5px] font-bold tracking-[0.16em] text-gold-ink uppercase">Most popular</span>
                  </>
                )}
                <div className="grid gap-1">
                  <h3 className="m-0 font-serif text-[30px] font-display">{p.name}</h3>
                  <span className="text-[13.5px] text-muted">{p.note}</span>
                </div>
                <div className={`font-serif text-[52px] leading-none ${best ? 'text-gold-grad' : ''}`}>{p.price}</div>
                <ul className="m-0 grid list-none gap-3 p-0 text-[14px]">
                  {p.items.map(([t, on]) => (
                    <li key={t} className={`flex items-start gap-3 ${on ? '' : 'text-faint line-through decoration-line-strong'}`}>
                      <span className={`mt-0.5 shrink-0 ${on ? 'text-gold' : 'text-faint'}`}>{on ? <I.check width={16} /> : <I.x width={16} />}</span>
                      {t}
                    </li>
                  ))}
                </ul>
                <Link href="/register" className={`btn lg mt-auto w-full ${best ? 'gold' : 'dark'}`}>Get started</Link>
              </StaggerItem>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
}
