'use client';
import dynamic from 'next/dynamic';
import { AnimatePresence, motion, useInView } from 'motion/react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { I } from '@/components/Icons';
import { Reveal } from '@/components/motion/Reveal';
import { gemSrc } from '@/components/site/gems';
import { SectionHead, fire } from '@/components/site/ui';

const Showcase = dynamic(() => import('@/components/Showcase'), { ssr: false });

const STEPS = ['Loading the model', 'Cutting the stones', 'Polishing the metal', 'Setting the light'];

/**
 * Covers the stage until the ring is really drawn: the 3D code, the model and the first shader compile can take a
 * moment on a slow phone, and without this the visitor would stare at an empty black box.
 */
function StageLoader({ failed }: { failed: boolean }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (failed) return;
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 1100);
    return () => clearInterval(t);
  }, [failed]);
  return (
    <motion.div
      className="absolute inset-0 z-20 grid place-items-center bg-[radial-gradient(50%_45%_at_50%_45%,rgba(212,178,122,0.14),transparent),#0c0c0e]"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04, filter: 'blur(10px)', transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] } }}
      role="status"
      aria-live="polite"
    >
      <div className="grid justify-items-center gap-6 px-6 text-center">
        <div className="relative h-32 w-32">
          {/* gold orbit spinner */}
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full animate-[spin_2.4s_linear_infinite]" aria-hidden>
            <defs>
              <linearGradient id="ls-arc" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#f3e0b3" />
                <stop offset="1" stopColor="#d4b27a" stopOpacity="0" />
              </linearGradient>
            </defs>
            <circle cx="50" cy="50" r="47" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
            <circle cx="50" cy="50" r="47" fill="none" stroke="url(#ls-arc)" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="110 300" />
          </svg>
          <img
            src={gemSrc('round', true)}
            alt=""
            width={192}
            height={192}
            className={`absolute inset-6 h-[calc(100%-48px)] w-[calc(100%-48px)] object-contain drop-shadow-[0_10px_24px_rgba(212,178,122,0.35)] ${failed ? 'opacity-40 grayscale' : 'animate-[spin_9s_linear_infinite]'}`}
          />
        </div>
        {failed ? (
          <p className="m-0 max-w-xs text-[14px] leading-relaxed text-ink-2">The 3D preview couldn&apos;t load here. Refresh the page to try again.</p>
        ) : (
          <div className="grid justify-items-center gap-3">
            <AnimatePresence mode="wait">
              <motion.p
                key={step}
                className="m-0 text-[11.5px] font-semibold tracking-[0.3em] text-gold uppercase"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.35 }}
              >
                {STEPS[step]}
              </motion.p>
            </AnimatePresence>
            <span className="relative block h-px w-40 overflow-hidden bg-line-strong">
              <motion.span
                className="absolute inset-y-0 left-0 bg-gold-grad"
                initial={{ width: '6%' }}
                animate={{ width: `${((step + 1) / STEPS.length) * 92}%` }}
                transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
              />
            </span>
          </div>
        )}
      </div>
    </motion.div>
  );
}

/**
 * "Spin it yourself": the real buyer renderer, on the page. WebGL only starts once the stage is close to the screen,
 * so the hero stays light and phones that never scroll this far never pay for it. StageLoader covers the stage
 * from the start and fades out only when the first frames are drawn.
 */
export default function LiveStudio() {
  const stage = useRef<HTMLDivElement>(null);
  const near = useInView(stage, { once: true, margin: '300px 0px 300px 0px' });
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <section id="live" className="theme-dark relative overflow-hidden bg-[#0b0b0d] pb-[clamp(80px,10vw,140px)] text-ink">
      <div className="wrap">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <SectionHead eyebrow="Spin it yourself" title={['The same renderer', fire('your buyers get.')]} lede="A halo ring with micro pavé, rendered live in your browser. Change the metal and the centre stone, then turn it in your hand." />
          <Reveal delay={0.2} className="shrink-0">
            <Link href="/register" className="btn gold lg">Upload your own <I.arrow width={16} /></Link>
          </Reveal>
        </div>

        <Reveal delay={0.1} y={40} className="mt-12 lg:mt-16">
          <div ref={stage} className="relative h-[min(72vh,640px)] min-h-[420px] overflow-hidden rounded-[32px] border border-line bg-[#0c0c0e] shadow-deep sm:rounded-[40px]">
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_45%_at_50%_45%,rgba(212,178,122,0.12),transparent)]" />
            {near && <Showcase onReady={() => setReady(true)} onError={() => setFailed(true)} />}
            <AnimatePresence>{!ready && <StageLoader key="loader" failed={failed} />}</AnimatePresence>
            <div aria-hidden className="pointer-events-none absolute inset-x-[15%] top-0 fire-hairline" />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
