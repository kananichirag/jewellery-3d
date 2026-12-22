import Link from 'next/link';
import { I } from '@/components/Icons';
import { Scene } from '@/components/motion/Scene';
import { MarketingPage } from '@/components/SiteChrome';
import { Reveal, Stagger, StaggerItem } from '@/components/motion/Reveal';
import FloatingGems from '@/components/site/FloatingGems';
import { SectionHead, gold, IconBadge } from '@/components/site/ui';
import { BRAND, SUPPORT_EMAIL, SUPPORT_WHATSAPP } from '@/lib/config';
import { pageMeta } from '@/lib/seo';

export const metadata = pageMeta('/contact', 'Contact', `Talk to the ${BRAND} team about 3D jewellery viewers for your shop, brand or manufacturing house.`);

/**
 * Contact. There is no form backend, so this page only offers channels that really reach someone:
 * email (NEXT_PUBLIC_SUPPORT_EMAIL) and WhatsApp (NEXT_PUBLIC_SUPPORT_WHATSAPP), shown when configured.
 */
export default function Contact() {
  const waText = encodeURIComponent(`Hello ${BRAND} team, I'd like to know more about 3D viewers for my jewellery.`);
  const channels = [
    SUPPORT_WHATSAPP && { icon: I.whatsapp, t: 'WhatsApp', d: 'Quickest for questions about files, plans and setup.', cta: 'Chat with us', href: `https://wa.me/${SUPPORT_WHATSAPP}?text=${waText}`, ext: true },
    SUPPORT_EMAIL && { icon: I.mail, t: 'Email', d: 'For partnerships, larger catalogues and anything detailed.', cta: SUPPORT_EMAIL, href: `mailto:${SUPPORT_EMAIL}`, ext: false },
  ].filter(Boolean) as { icon: typeof I.mail; t: string; d: string; cta: string; href: string; ext: boolean }[];

  const help = [
    { icon: I.layers, t: 'Which file should I export?', d: 'Step-by-step exports for Rhino, MatrixGold, JewelCAD and more.', href: '/export-guide' },
    { icon: I.shield, t: 'How are my designs protected?', d: 'Encryption, streaming and watermarks, explained.', href: '/security' },
    { icon: I.help, t: 'Common questions', d: 'Apps, prices, enquiries and plans.', href: '/#faq' },
  ];

  return (
    <MarketingPage>
      <Scene enter="none" exit="lift">
      <section className="relative overflow-hidden pt-12 pb-[clamp(80px,10vw,130px)] lg:pt-20">
        <FloatingGems gems={[{ id: 'heart', x: 82, y: 8, size: 100, depth: 60, rotate: -12, hideBelow: 640 }, { id: 'oval', x: 6, y: 62, size: 70, depth: 40, rotate: 20, blur: true, hideBelow: 1024 }]} />
        <div className="wrap relative grid gap-14">
          <SectionHead as="h1" eyebrow="Contact" title={['Let’s talk about', gold('your collection.')]} lede="Tell us what you make and how you sell it. We'll help you get your first designs live, whether that's five rings or five thousand SKUs." />

          {channels.length > 0 ? (
            <Stagger className={`grid gap-4 ${channels.length > 1 ? 'md:grid-cols-2' : 'max-w-xl'}`}>
              {channels.map((c) => (
                <StaggerItem key={c.t}>
                  <a href={c.href} {...(c.ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="group grid h-full gap-5 rounded-[28px] border border-line bg-surface p-7 shadow-soft transition-all duration-500 hover:-translate-y-1 hover:shadow-lift sm:p-9">
                    <IconBadge icon={c.icon} size="lg" />
                    <span className="grid gap-2">
                      <b className="font-serif text-[30px] font-display">{c.t}</b>
                      <span className="text-[15px] leading-relaxed text-muted">{c.d}</span>
                    </span>
                    <span className="inline-flex items-center gap-2 text-[15px] font-medium break-all text-gold">
                      {c.cta} <I.arrow width={16} className="shrink-0 transition-transform group-hover:translate-x-1" />
                    </span>
                  </a>
                </StaggerItem>
              ))}
            </Stagger>
          ) : (
            <Reveal className="theme-dark grid max-w-2xl gap-5 rounded-[28px] bg-[#0e0e11] p-7 text-ink sm:p-9">
              <b className="font-serif text-[28px] font-display">Start free and see it for yourself.</b>
              <span className="text-[15px] leading-relaxed text-muted">Your first five designs are free, with no card needed. The guides below answer the questions we are asked most.</span>
              <Link href="/register" className="btn gold lg w-fit">Create your free account <I.arrow width={16} /></Link>
            </Reveal>
          )}
        </div>
      </section>
      </Scene>

      <Scene enter="rise" exit="recede">
      <section className="bg-surface-2/60 py-[clamp(70px,9vw,110px)]">
        <div className="wrap grid gap-10">
          <SectionHead eyebrow="Before you write" title={['Your answer may', gold('already be here.')]} />
          <Stagger className="grid gap-4 md:grid-cols-3">
            {help.map((h) => (
              <StaggerItem key={h.t}>
                <Link href={h.href} className="group grid h-full content-start gap-3 rounded-[24px] border border-line bg-surface p-6 transition-shadow duration-500 hover:shadow-lift">
                  <IconBadge icon={h.icon} />
                  <b className="font-serif text-[22px] font-display">{h.t}</b>
                  <span className="text-[14px] leading-relaxed text-muted">{h.d}</span>
                  <I.arrow width={16} className="mt-2 text-gold transition-transform group-hover:translate-x-1" />
                </Link>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>
      </Scene>
    </MarketingPage>
  );
}
