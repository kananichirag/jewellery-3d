import Link from 'next/link';
import { RingBlueprint } from '@/components/Art';
import { I } from '@/components/Icons';
import { Scene } from '@/components/motion/Scene';
import { MarketingPage } from '@/components/SiteChrome';
import { Reveal, Stagger, StaggerItem } from '@/components/motion/Reveal';
import FinalCta from '@/components/site/FinalCta';
import FloatingGems from '@/components/site/FloatingGems';
import { AUDIENCES, STEPS } from '@/components/site/content';
import { SectionHead, gold } from '@/components/site/ui';
import { pageMeta } from '@/lib/seo';

export const metadata = pageMeta('/solutions', '3D Jewellery Viewer for Retailers, Manufacturers & CAD Designers', 'Live 3D jewellery for retail jewellers, manufacturers and wholesalers, and CAD designers: share every design as a protected 360° view by link, QR code or WhatsApp.');

const COMPARE = [
  ['Ready before casting', 'No', 'Yes', 'Yes'],
  ['Buyer can turn it and zoom in', 'No', 'Video only', 'Yes'],
  ['Buyer can switch metal and stone', 'No', 'One render each', 'Yes, live'],
  ['Same link on WhatsApp, QR and web', '—', '—', 'Yes'],
  ['Your CAD file stays protected', '—', 'Depends on the studio', 'Yes'],
] as const;

export default function Solutions() {
  return (
    <MarketingPage>
      {/* hero */}
      <Scene enter="none" exit="lift">
      <section className="relative overflow-hidden pt-10 pb-20 lg:pt-16 lg:pb-28">
        <div className="wrap grid items-center gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
          <div className="grid gap-8">
            <SectionHead as="h1" eyebrow="Solutions" title={['One studio for every', gold('jewellery business.')]} lede="Whether you sell from a showroom, supply hundreds of retailers or design for clients, every piece becomes a link a buyer can hold." />
            <Reveal delay={0.3} className="flex flex-wrap gap-2">
              {AUDIENCES.map((a) => (
                <a key={a.id} href={`#${a.id}`} className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-surface px-4 py-2.5 text-[13.5px] transition-colors hover:border-gold">
                  {a.tab} <I.arrow width={14} className="rotate-90 text-gold" />
                </a>
              ))}
            </Reveal>
          </div>
          <Reveal delay={0.15} y={40} className="relative">
            <div className="overflow-hidden rounded-[32px] shadow-deep">
              <img src="/scenes/workbench.webp" srcSet="/scenes/workbench-800.webp 800w, /scenes/workbench.webp 1600w" sizes="(min-width: 1024px) 560px, 92vw" alt="A jeweller's workbench with a ring CAD model on a laptop, loose diamonds, a loupe and a finished gold ring" width={1600} height={1200} fetchPriority="high" className="block w-full" />
            </div>
            <FloatingGems className="!overflow-visible" gems={[{ id: 'pear', x: -6, y: -8, size: 90, depth: 50, rotate: -16, hideBelow: 640 }, { id: 'radiant', x: 88, y: 82, size: 80, depth: 70, rotate: 12 }]} />
          </Reveal>
        </div>
      </section>
      </Scene>

      {/* audience blocks */}
      {AUDIENCES.map((a, idx) => (
        <Scene key={a.id} enter={idx % 2 ? 'slide-right' : 'slide-left'} exit="fade">
        <section id={a.id} className={`scroll-mt-24 overflow-x-clip py-[clamp(70px,9vw,120px)] ${idx % 2 ? 'bg-surface-2/60' : ''}`}>
          <div className="wrap grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
            <Reveal y={40} className={`relative ${idx % 2 ? 'lg:order-2' : ''}`}>
              <div className="relative aspect-[4/3] overflow-hidden rounded-[30px] shadow-lift">
                {a.image ? (
                  <img src={a.image} alt="" width={960} height={720} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                ) : (
                  <div className="theme-dark grid h-full place-items-center bg-[radial-gradient(60%_60%_at_50%_45%,rgba(212,178,122,0.18),transparent),#0f0f12] [&_svg]:h-auto [&_svg]:w-[68%]">
                    <RingBlueprint />
                  </div>
                )}
              </div>
              <img src={`/gems/${['oval', 'emerald', 'marquise'][idx]}-sm.webp`} alt="" aria-hidden width={110} height={110} className={`absolute -bottom-8 w-24 animate-float drop-shadow-xl motion-reduce:animate-none sm:w-28 ${idx % 2 ? '-left-4' : '-right-4'}`} />
            </Reveal>
            <div className="grid gap-7">
              <SectionHead eyebrow={`For ${a.tab.toLowerCase()}`} title={[a.title]} lede={a.lede} />
              <Stagger as="ul" className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
                {a.points.map((p) => (
                  <StaggerItem as="li" key={p.t} className="grid gap-1.5 rounded-[20px] border border-line bg-surface p-5">
                    <b className="flex flex-wrap items-center gap-2 font-medium">
                      <I.check width={16} className="text-gold" /> {p.t}
                      {'soon' in p && p.soon && <span className="rounded-full border border-line-strong px-2 py-0.5 text-[10px] font-semibold tracking-[0.12em] text-muted uppercase">Soon</span>}
                    </b>
                    <span className="text-[14px] leading-relaxed text-muted">{p.d}</span>
                  </StaggerItem>
                ))}
              </Stagger>
            </div>
          </div>
        </section>
        </Scene>
      ))}

      {/* comparison */}
      <Scene enter="tilt" exit="recede">
      <section className="py-[clamp(80px,10vw,140px)]">
        <div className="wrap grid gap-12">
          <SectionHead center eyebrow="Why live 3D" title={['Photos show a piece.', gold('3D sells it.')]} lede="How a live 3D link compares with the ways jewellery is usually shown online." />
          <Reveal className="overflow-x-auto rounded-[26px] border border-line bg-surface shadow-soft">
            <table className="w-full min-w-[620px] border-collapse text-left text-[14px]">
              <thead>
                <tr className="text-[11px] tracking-[0.16em] text-muted uppercase">
                  <th className="p-5 font-medium" />
                  <th className="p-5 font-medium">Product photos</th>
                  <th className="p-5 font-medium">Rendered images</th>
                  <th className="theme-dark rounded-t-2xl bg-[#16120c] p-5 font-semibold text-gold">Live 3D link</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map((r, i) => (
                  <tr key={r[0]} className="border-t border-line">
                    <th scope="row" className="p-5 font-medium">{r[0]}</th>
                    <td className="p-5 text-muted">{r[1]}</td>
                    <td className="p-5 text-muted">{r[2]}</td>
                    <td className={`theme-dark bg-[#16120c] p-5 text-ink ${i === COMPARE.length - 1 ? 'rounded-b-2xl' : ''}`}>
                      <span className="inline-flex items-center gap-2"><I.check width={15} className="text-gold" /> {r[3]}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Reveal>
        </div>
      </section>
      </Scene>

      {/* workflow recap */}
      <Scene enter="zoom" exit="fade">
      <section className="bg-surface-2/60 py-[clamp(80px,10vw,120px)]">
        <div className="wrap grid gap-12">
          <SectionHead center eyebrow="The workflow" title={['Same three steps,', gold('whatever you make.')]} />
          <Stagger className="grid gap-4 md:grid-cols-3">
            {STEPS.map((s) => (
              <StaggerItem key={s.n} className="grid content-start gap-3 rounded-[24px] border border-line bg-surface p-7">
                <span className="font-serif text-[40px] leading-none text-gold-grad">{s.n}</span>
                <b className="font-serif text-[24px] font-display">{s.t}</b>
                <span className="text-[14.5px] leading-relaxed text-muted">{s.d}</span>
              </StaggerItem>
            ))}
          </Stagger>
          <Reveal className="flex justify-center">
            <Link href="/#how" className="btn dark lg">See it in motion <I.arrow width={16} /></Link>
          </Reveal>
        </div>
      </section>
      </Scene>

      <FinalCta />
    </MarketingPage>
  );
}
