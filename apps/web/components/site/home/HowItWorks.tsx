'use client';
import { AnimatePresence, motion } from 'motion/react';
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { METALS, STONES } from '@j3d/shared';
import { MetalSwatch, StoneSwatch } from '@j3d/ui';
import { RingBlueprint } from '@/components/Art';
import { I } from '@/components/Icons';
import { gsap, ScrollTrigger, useGSAP } from '@/components/motion/gsap';
import { scrollToTarget } from '@/components/motion/SmoothScroll';
import { STEPS } from '@/components/site/content';
import { Phone, SectionHead, fire } from '@/components/site/ui';

/* ── The three stage visuals (illustrations of the real flow) ───────────────────────── */

function UploadVisual() {
  return (
    <div className="relative grid h-full place-items-center">
      <div className="opacity-90 [&_svg]:h-auto [&_svg]:w-[min(340px,70vw)]">
        <RingBlueprint />
      </div>
      <div className="absolute right-3 bottom-3 left-3 grid gap-3 rounded-2xl border border-line-strong bg-[#141417]/90 p-4 backdrop-blur sm:right-6 sm:bottom-6 sm:left-auto sm:w-72">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gold-grad text-gold-ink"><I.upload width={17} /></span>
          <div className="min-w-0 text-[13px]">
            <b className="block truncate font-medium">halo-ring.3dm</b>
            <span className="text-muted">Preparing your design…</span>
          </div>
        </div>
        <div className="h-1 overflow-hidden rounded bg-surface-3">
          <motion.div className="h-full bg-gold-grad" initial={{ width: '8%' }} animate={{ width: '100%' }} transition={{ duration: 2.4, ease: 'easeInOut', repeat: Infinity, repeatDelay: 1 }} />
        </div>
        <ul className="m-0 grid list-none gap-1.5 p-0 text-[12.5px] text-ink-2">
          {['Units fixed to millimetres', 'Parts split and named', 'Stones found and grouped', 'Encrypted with its own key'].map((t) => (
            <li key={t} className="flex items-center gap-2"><I.check width={14} className="text-ok" /> {t}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/**
 * Step 2, "Customise": a small working picker. The swatches are real buttons: a metal shows that metal's ring,
 * a stone shows that stone, and the card names both. The choice lives in HowItWorks (context), so it survives the
 * stage cross-fading out and back, and the desktop stage and the mobile copy stay in step.
 */
type Pick = { metal: string; stone: string; last: 'metal' | 'stone' };
const PickCtx = createContext<{ pick: Pick; set: (p: Partial<Pick>) => void }>({ pick: { metal: 'yg', stone: 'dia', last: 'metal' }, set: () => {} });

const GOLD_KT: Record<string, string> = { yg: '18k ', rg: '18k ', wg: '18k ' };

function StudioVisual() {
  const { pick, set } = useContext(PickCtx);
  const metals = METALS.filter((m) => ['yg', 'rg', 'wg', 'pt'].includes(m.id));
  const stones = STONES.filter((x) => ['dia', 'rub', 'eme', 'sap'].includes(x.id));
  const m = metals.find((x) => x.id === pick.metal) ?? metals[0]!;
  const st = stones.find((x) => x.id === pick.stone) ?? stones[0]!;
  const shown = pick.last === 'metal' ? m.id : st.id;
  const btn = 'grid cursor-pointer place-items-center rounded-full p-0.5 outline-none transition-transform duration-300 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-gold/70';
  return (
    <div className="relative grid h-full place-items-center">
      <div className="relative aspect-square w-[min(400px,76%)] lg:w-[min(400px,72%)]">
        <AnimatePresence initial={false}>
          <motion.img
            key={shown}
            src={`/materials/${shown}.webp`}
            alt={pick.last === 'metal' ? `Ring in ${m.label.toLowerCase()}` : `${st.label}, loose`}
            width={800}
            height={800}
            loading="lazy"
            className="absolute inset-0 h-full w-full rounded-[28px] object-cover [mask-image:radial-gradient(closest-side,#000_72%,transparent)]"
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          />
        </AnimatePresence>
      </div>
      <div aria-live="polite" className="absolute top-3 left-3 grid gap-1.5 rounded-2xl border border-line-strong bg-[#141417]/90 px-3 py-2 text-[12px] sm:gap-2 sm:px-4 sm:py-3 sm:text-[12.5px] backdrop-blur sm:top-6 sm:left-6">
        <span className="grid gap-0.5">
          <span className="text-[10.5px] tracking-[0.2em] text-muted uppercase">Band</span>
          <b className="font-medium">{GOLD_KT[m.id] ?? ''}{m.label}</b>
        </span>
        <span className="grid gap-0.5">
          <span className="text-[10.5px] tracking-[0.2em] text-muted uppercase">Centre stone</span>
          <b className="font-medium">{st.label}</b>
        </span>
      </div>
      <div className="absolute right-3 bottom-3 left-3 flex flex-wrap items-center justify-center gap-1.5 rounded-[26px] border border-line-strong bg-[#141417]/90 p-2 backdrop-blur sm:right-6 sm:bottom-6 sm:left-6 sm:gap-2 sm:rounded-full">
        <div role="radiogroup" aria-label="Metal" className="flex items-center gap-1.5 sm:gap-2">
          {metals.map((x) => (
            <button key={x.id} type="button" role="radio" aria-checked={pick.metal === x.id} aria-label={x.label} title={x.label} className={btn} onClick={() => set({ metal: x.id, last: 'metal' })}>
              <MetalSwatch id={x.id} size={28} selected={pick.metal === x.id} />
            </button>
          ))}
        </div>
        <span aria-hidden className="mx-1 h-5 w-px bg-line-strong max-[400px]:hidden" />
        <div role="radiogroup" aria-label="Centre stone" className="flex items-center gap-1.5 sm:gap-2">
          {stones.map((x) => (
            <button key={x.id} type="button" role="radio" aria-checked={pick.stone === x.id} aria-label={x.label} title={x.label} className={btn} onClick={() => set({ stone: x.id, last: 'stone' })}>
              <StoneSwatch id={x.id} size={28} selected={pick.stone === x.id} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function ShareVisual() {
  return (
    <div className="relative grid h-full place-items-center py-6">
      <Phone src="/showcase/buyer-view.jpg" alt="" className="!max-w-[220px]" />
      <div className="absolute top-8 left-2 grid place-items-center gap-1 rounded-2xl bg-white p-3 text-center text-[10px] font-semibold tracking-[0.12em] text-[#16120c] uppercase shadow-deep sm:left-8">
        <I.qr width={56} height={56} />
        Scan to view
      </div>
      <div className="absolute right-2 bottom-10 inline-flex items-center gap-2 rounded-full bg-[#1f2a22] px-4 py-2.5 text-[13px] text-[#b7f5cb] shadow-deep ring-1 ring-wa/40 sm:right-8">
        <I.whatsapp width={16} /> New enquiry
      </div>
    </div>
  );
}

const VISUALS = [UploadVisual, StudioVisual, ShareVisual];

/**
 * "CAD in, brilliance out": three steps on the left, one sticky stage on the right (desktop). GSAP ScrollTrigger marks
 * the step in the middle of the screen as active and draws the gold progress line; Motion cross-fades the stage.
 * Each step is ~a screen tall on desktop so the stage stays pinned beside all three.
 * Below 1024px each step simply carries its own visual. The section clips with overflow-clip, not overflow-hidden:
 * hidden would make it a scroll container and the sticky stage would stop sticking.
 */
export default function HowItWorks() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const [pick, setPick] = useState<Pick>({ metal: 'yg', stone: 'dia', last: 'metal' });
  const set = useCallback((p: Partial<Pick>) => setPick((o) => ({ ...o, ...p })), []);
  const ctx = useMemo(() => ({ pick, set }), [pick, set]);

  /** Step dots on the stage: jump to that step (the stage follows, as it does when scrolling). */
  function toStep(i: number) {
    const el = root.current?.querySelectorAll<HTMLElement>('[data-step]')[i];
    if (el) scrollToTarget(el);
  }

  useGSAP(
    () => {
      const steps = gsap.utils.toArray<HTMLElement>('[data-step]');
      steps.forEach((el, i) =>
        ScrollTrigger.create({ trigger: el, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => s.isActive && setActive(i) }),
      );
      gsap.fromTo('[data-progress]', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '[data-steps]', start: 'top 55%', end: 'bottom 55%', scrub: true } });
    },
    { scope: root },
  );

  const Stage = VISUALS[active];

  return (
    <PickCtx.Provider value={ctx}>
    <section ref={root} id="how" className="theme-dark relative overflow-clip bg-[#0b0b0d] py-[clamp(80px,11vw,150px)] text-ink">
      <div aria-hidden className="pointer-events-none absolute top-0 left-1/2 h-[480px] w-[900px] max-w-[160vw] -translate-x-1/2 bg-[radial-gradient(closest-side,rgba(212,178,122,0.14),transparent)]" />
      <div className="wrap relative">
        <SectionHead eyebrow="How it works" title={['CAD in.', fire('Brilliance out.')]} lede="Three steps from the file on your computer to a piece your buyer can turn in their own hand." />

        <div className="mt-16 grid gap-14 lg:mt-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-20">
          <ol data-steps className="relative m-0 grid list-none gap-14 p-0 lg:gap-0 lg:py-[6vh]">
            <span aria-hidden className="absolute top-0 bottom-0 left-[19px] hidden w-px bg-line-strong lg:block" />
            <span aria-hidden data-progress className="absolute top-0 bottom-0 left-[19px] hidden w-px origin-top bg-gold-grad lg:block" />
            {STEPS.map((s, i) => {
              const V = VISUALS[i];
              return (
                <li key={s.n} data-step className="relative grid content-start gap-4 lg:min-h-[78vh] lg:pl-16 lg:last:min-h-[62vh]">
                  <span
                    className={`grid h-10 w-10 place-items-center rounded-full border font-serif text-[17px] transition-all duration-500 lg:absolute lg:top-0 lg:left-0 ${
                      active === i ? 'border-transparent bg-gold-grad text-gold-ink shadow-[0_0_30px_rgba(212,178,122,0.45)]' : 'border-line-strong bg-[#0b0b0d] text-muted'
                    }`}
                  >
                    {s.n}
                  </span>
                  <h3 className={`m-0 font-serif text-[clamp(28px,3vw,40px)] font-display transition-colors duration-500 lg:mt-[-2px] ${active === i ? 'text-ink' : 'lg:text-muted'}`}>{s.t}</h3>
                  <p className="m-0 max-w-md text-[15.5px] leading-relaxed text-muted">{s.d}</p>
                  <div className="mt-4 aspect-[4/3.4] overflow-hidden max-[519px]:aspect-[4/4.7] rounded-[28px] border border-line bg-[radial-gradient(70%_60%_at_50%_40%,rgba(212,178,122,0.12),transparent),#101013] lg:hidden">
                    <V />
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="hidden lg:block">
            <div className="sticky top-[max(96px,calc(50vh-min(36vh,300px)))] mx-auto aspect-[4/4.2] max-h-[min(72vh,600px)] max-w-full overflow-hidden rounded-[36px] border border-line bg-[radial-gradient(70%_60%_at_50%_40%,rgba(212,178,122,0.14),transparent),#101013] shadow-deep">
              <div className="absolute top-5 left-1/2 z-10 flex -translate-x-1/2 gap-0.5">
                {STEPS.map((s, i) => (
                  <button
                    key={s.n}
                    type="button"
                    aria-label={`Step ${s.n}: ${s.t}`}
                    aria-current={active === i ? 'step' : undefined}
                    onClick={() => toStep(i)}
                    className="group grid h-5 cursor-pointer place-items-center px-0.5 outline-none focus-visible:ring-2 focus-visible:ring-gold/70 rounded-full"
                  >
                    <span className={`block h-1 rounded-full transition-all duration-500 ${active === i ? 'w-8 bg-gold' : 'w-3 bg-line-strong group-hover:w-5 group-hover:bg-ink-2'}`} />
                  </button>
                ))}
              </div>
              <AnimatePresence mode="wait">
                <motion.div
                  key={active}
                  className="absolute inset-0"
                  initial={{ opacity: 0, scale: 0.96, filter: 'blur(6px)' }}
                  animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, scale: 1.03, filter: 'blur(6px)' }}
                  transition={{ duration: 0.55 }}
                >
                  <Stage />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
    </PickCtx.Provider>
  );
}
