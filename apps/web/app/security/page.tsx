import Link from 'next/link';
import { VIEWER_CHUNK_SIZE, VIEWER_TOKEN_TTL_S } from '@j3d/shared';
import { I } from '@/components/Icons';
import { Scene } from '@/components/motion/Scene';
import { MarketingPage } from '@/components/SiteChrome';
import { Reveal, Stagger, StaggerItem } from '@/components/motion/Reveal';
import FinalCta from '@/components/site/FinalCta';
import { PROTECTION_LEVELS } from '@/components/site/content';
import { SectionHead, fire, gold, IconBadge } from '@/components/site/ui';
import { pageMeta } from '@/lib/seo';

export const metadata = pageMeta('/security', 'How Your Jewellery Designs Stay Protected', 'How every jewellery design is protected: per-file encryption, encrypted streaming, short-lived tokens, randomised parts and per-account watermarks. Your CAD file is never shared.');

/** Each step is what the code does today (apps/api, apps/worker, packages/server-core). */
const JOURNEY = [
  { icon: I.upload, t: 'You upload', d: 'We check that the file really is a CAD model, not something renamed, before accepting it. Uploads travel over HTTPS in 5 MB pieces.' },
  { icon: I.lock, t: 'Stored encrypted', d: 'The original is encrypted with AES-256-GCM using a key made for that file alone, and that key is itself locked with our master key. Nothing is ever stored in plain form.' },
  { icon: I.layers, t: 'A separate viewer copy', d: 'Buyers never get your original. We build a viewer copy with randomised part names, no metadata, and an invisible watermark tied to your account.' },
  { icon: I.server, t: 'Streamed in sealed pieces', d: `A viewer gets a token that expires after ${VIEWER_TOKEN_TTL_S} seconds and a key for that session only. The copy arrives in ${VIEWER_CHUNK_SIZE / 1024} KB pieces, re-encrypted for that session, and only to your viewer domain.` },
  { icon: I.eye, t: 'Shown, never handed over', d: 'The buyer’s browser decrypts the pieces in memory and draws them. There is no download button and no file link, and the viewer code itself is obfuscated.' },
];

const NEVER = [
  'Send your original production file to anyone',
  'Show your phone number on a public page (the WhatsApp button goes through a redirect)',
  'Put your name, plan or internal IDs in the data buyers receive',
  'Keep serving links for an account that has been suspended',
];

export default function Security() {
  return (
    <MarketingPage darkHero>
      {/* hero on black velvet */}
      <Scene panel enter="case" exit="curtain">
      <section className="theme-dark relative isolate -mt-[68px] overflow-hidden bg-[#050506] pt-[68px] text-ink lg:-mt-[76px] lg:pt-[76px]">
        <img src="/scenes/hero-fire.webp" srcSet="/scenes/hero-fire-960.webp 960w, /scenes/hero-fire.webp 1920w" sizes="100vw" alt="" aria-hidden fetchPriority="high" className="absolute inset-0 -z-10 h-full w-full object-cover object-[20%_center] opacity-60" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(5,5,6,0.1),rgba(5,5,6,0.8)_50%,#050506_80%)] max-lg:bg-[linear-gradient(180deg,rgba(5,5,6,0.5),#050506_75%)]" />
        <div className="wrap grid min-h-[min(760px,88svh)] items-center py-20 lg:grid-cols-2">
          <div className="hidden lg:block" />
          <SectionHead as="h1" eyebrow="Security" title={['Your designs are', fire('the business.')]} lede="A jewellery design can take weeks to model. Here is exactly how we keep yours from walking out of the door, step by step, with nothing hidden." />
        </div>
      </section>
      </Scene>

      {/* the journey of a file */}
      <Scene enter="rise" exit="tilt-back">
      <section className="py-[clamp(80px,10vw,140px)]">
        <div className="wrap grid gap-14 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHead eyebrow="The journey of a design" title={['From your desk', gold('to their screen.')]} lede="Five stages, and at none of them does a usable copy of your production file reach a buyer." />
          </div>
          <Stagger as="ol" className="relative m-0 grid list-none gap-4 p-0">
            <span aria-hidden className="absolute top-6 bottom-6 left-[27px] w-px bg-gradient-to-b from-gold/60 via-line-strong to-transparent" />
            {JOURNEY.map((s, i) => (
              <StaggerItem as="li" key={s.t} className="relative grid grid-cols-[auto_1fr] gap-5 rounded-[24px] border border-line bg-surface p-5 shadow-soft sm:p-6">
                <IconBadge icon={s.icon} size="lg" className="z-10" />
                <span className="grid gap-1.5">
                  <span className="text-[11px] font-semibold tracking-[0.22em] text-gold uppercase">Step {i + 1}</span>
                  <b className="font-serif text-[24px] leading-tight font-display">{s.t}</b>
                  <span className="text-[14.5px] leading-relaxed text-muted">{s.d}</span>
                </span>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>
      </Scene>

      {/* protection levels */}
      <Scene panel enter="circle" exit="case">
      <section className="theme-dark relative overflow-hidden bg-[#0b0b0d] py-[clamp(80px,10vw,140px)] text-ink">
        <img src="/gems/asscher.webp" alt="" aria-hidden width={512} height={512} className="pointer-events-none absolute -right-20 -bottom-24 w-[420px] rotate-12 opacity-25 blur-[2px]" />
        <div className="wrap relative grid gap-12">
          <SectionHead center eyebrow="Protection levels" title={['Choose how much', fire('each design reveals.')]} lede="Every design starts at level 1. Higher levels are for your most valuable pieces." />
          <Stagger className="grid gap-4 md:grid-cols-3">
            {PROTECTION_LEVELS.map((l, i) => (
              <StaggerItem key={l.t} className="grid content-start gap-4 rounded-[26px] border border-line bg-white/[0.03] p-7">
                <div className="flex items-center justify-between">
                  <span className="font-serif text-[48px] leading-none text-gold-grad">{i + 1}</span>
                  <span className={`rounded-full px-2.5 py-1 text-[10.5px] font-semibold tracking-[0.1em] uppercase ${i === 0 ? 'bg-ok/15 text-ok' : 'border border-line-strong text-muted'}`}>{l.status}</span>
                </div>
                <b className="font-serif text-[26px] font-display">{l.t}</b>
                <span className="text-[14.5px] leading-relaxed text-muted">{l.d}</span>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>
      </Scene>

      {/* never + honest note */}
      <Scene enter="zoom" exit="fade">
      <section className="py-[clamp(80px,10vw,140px)]">
        <div className="wrap grid gap-6 lg:grid-cols-2">
          <Reveal className="grid content-start gap-6 rounded-[28px] border border-line bg-surface p-7 shadow-soft sm:p-10">
            <span className="eyebrow-line">Promises</span>
            <h2 className="m-0 font-serif text-[clamp(30px,3.4vw,44px)] leading-tight font-display">What we never do</h2>
            <ul className="m-0 grid list-none gap-4 p-0">
              {NEVER.map((n) => (
                <li key={n} className="grid grid-cols-[auto_1fr] items-start gap-3 text-[15px] leading-relaxed">
                  <span className="mt-0.5 grid h-6 w-6 place-items-center rounded-full bg-err/10 text-err"><I.x width={13} /></span>
                  {n}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.12} className="theme-dark relative grid content-start gap-6 overflow-hidden rounded-[28px] bg-[#0e0e11] p-7 text-ink sm:p-10">
            <img src="/gems/round-sm.webp" alt="" aria-hidden width={120} height={120} className="absolute top-6 right-6 w-20 animate-float motion-reduce:animate-none" />
            <span className="eyebrow-line">An honest note</span>
            <h2 className="m-0 max-w-sm font-serif text-[clamp(30px,3.4vw,44px)] leading-tight font-display">Traceable, not magic.</h2>
            <p className="m-0 text-[15px] leading-relaxed text-muted">
              Anything shown on a screen can be screen-recorded, and no web viewer can change that. What we can do, and do, is keep your production file unreachable, send buyers only an encrypted viewer copy that is never offered as a download, and make any leaked copy traceable to the account it came from.
            </p>
            <p className="m-0 text-[15px] leading-relaxed text-muted">
              For the full detail, read our <Link href="/privacy" className="text-gold-hi underline underline-offset-4">privacy policy</Link> or <Link href="/contact" className="text-gold-hi underline underline-offset-4">ask us anything</Link>.
            </p>
          </Reveal>
        </div>
      </section>
      </Scene>

      <FinalCta title={['Share every design.', fire('Keep every file.')]} />
    </MarketingPage>
  );
}
