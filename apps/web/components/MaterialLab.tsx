'use client';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { METALS, STONES } from '@j3d/shared';
import { I } from '@/components/Icons';

/**
 * Landing page "material library": the real metal and stone presets the viewer renders (packages/shared/src/materials.ts),
 * so this section can never promise a colour the product doesn't have. Each preset has a studio photograph in
 * public/materials/<id>.webp (800px) and <id>-sm.webp (160px); a preset without one falls back to a plain tile.
 */
const METAL_NOTES: Record<string, string> = {
  yg: 'The classic warm gold, rendered with a mirror polish.',
  rg: 'A soft pink-copper tone, popular for engagement rings and bands.',
  wg: 'A bright, cool white that makes diamonds look icier.',
  pt: 'A denser, slightly greyer white with a satin depth.',
  ag: 'A lighter, brighter white with a gentle soft polish.',
};
const STONE_NOTES: Record<string, string> = {
  dia: 'The highest refraction in the library, so it throws the most fire and sparkle.',
  rub: 'A deep pigeon-blood red with a strong glow.',
  eme: 'A cool, saturated green with a calmer, glassier shine.',
  sap: 'A royal blue that stays rich in low light.',
  ydi: 'A canary-yellow diamond with full diamond brilliance.',
  pdi: 'A soft blush-pink diamond with full diamond brilliance.',
};
const PHOTOS = new Set(['yg', 'rg', 'wg', 'pt', 'ag', 'dia', 'rub', 'eme', 'sap', 'ydi', 'pdi']);
const finish = (roughness: number) => (roughness <= 0.12 ? 'Mirror polish' : 'Soft polish');
const EASE = [0.22, 1, 0.36, 1] as const;

function Photo({ id, small, className = '' }: { id: string; small?: boolean; className?: string }) {
  if (!PHOTOS.has(id)) return <span className={`block bg-surface-3 ${className}`} />;
  const px = small ? 160 : 800;
  return <img src={`/materials/${id}${small ? '-sm' : ''}.webp`} alt="" width={px} height={px} loading="lazy" decoding="async" className={`block object-cover ${className}`} />;
}

export default function MaterialLab() {
  const [kind, setKind] = useState<'metal' | 'stone'>('metal');
  const [metal, setMetal] = useState('yg');
  const [stone, setStone] = useState('dia');
  const list = kind === 'metal' ? METALS : STONES;
  const key = kind === 'metal' ? metal : stone;
  const idx = list.findIndex((x) => x.id === key);
  const m = METALS.find((x) => x.id === metal)!;
  const s = STONES.find((x) => x.id === stone)!;
  const tone = kind === 'metal' ? m.color : s.color;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr] lg:gap-10">
      {/* photo stage */}
      <div className="theme-dark relative isolate grid min-h-[460px] grid-rows-[auto_1fr] overflow-hidden rounded-[32px] bg-[#060607] text-ink shadow-deep sm:min-h-[540px]">
        <AnimatePresence initial={false}>
          <motion.div
            key={key}
            aria-hidden
            className="absolute inset-0 -z-10"
            initial={{ opacity: 0, scale: 1.08 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ opacity: { duration: 0.7, ease: EASE }, scale: { duration: 6, ease: 'linear' } }}
          >
            <Photo id={key} className="h-full w-full object-[50%_40%]" />
          </motion.div>
        </AnimatePresence>
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(6,6,7,0.55)_0%,transparent_22%,transparent_46%,rgba(6,6,7,0.94)_84%)]" />
        <div aria-hidden className="fire-hairline pointer-events-none absolute inset-x-[12%] top-0" />

        <div className="flex items-start justify-between p-6 sm:p-8">
          <span className="eyebrow-line">{kind === 'metal' ? 'Metal' : 'Gemstone'}</span>
          <span className="font-serif text-[15px] text-ink-2 tabular-nums">
            {String(idx + 1).padStart(2, '0')} <span className="text-muted">/ {String(list.length).padStart(2, '0')}</span>
          </span>
        </div>

        <div className="relative grid content-end gap-3 p-6 sm:p-8" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.div key={key} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.45, ease: EASE }} className="grid gap-3">
              <h3 className="m-0 font-serif text-[clamp(32px,3.6vw,46px)] leading-none font-display">{kind === 'metal' ? m.label : s.label}</h3>
              <p className="m-0 max-w-md text-[15px] leading-relaxed text-ink-2">{kind === 'metal' ? METAL_NOTES[m.id] : STONE_NOTES[s.id]}</p>
              <dl className="m-0 mt-2 grid grid-cols-3 gap-4 border-t border-white/10 pt-4">
                <div className="grid gap-1">
                  <dt className="text-[10px] tracking-[0.2em] text-muted uppercase">{kind === 'metal' ? 'Finish' : 'Refractive index'}</dt>
                  <dd className="m-0 font-serif text-[19px]">{kind === 'metal' ? finish(m.roughness) : s.ior.toFixed(2)}</dd>
                </div>
                <div className="grid gap-1">
                  <dt className="text-[10px] tracking-[0.2em] text-muted uppercase">Tone</dt>
                  <dd className="m-0 inline-flex items-center gap-2 text-[13px] font-medium tracking-[0.04em]">
                    <i className="h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-white/25" style={{ background: tone }} />
                    {tone.toUpperCase()}
                  </dd>
                </div>
                <div className="grid gap-1">
                  <dt className="text-[10px] tracking-[0.2em] text-muted uppercase">In the viewer</dt>
                  <dd className="m-0 inline-flex items-center gap-1.5 text-[13px] font-medium text-ok">
                    <I.check width={14} height={14} /> Live 3D
                  </dd>
                </div>
              </dl>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* catalogue */}
      <div className="grid content-start gap-5">
        <div role="tablist" aria-label="Material type" className="relative inline-grid w-fit grid-cols-2 rounded-full border border-line bg-surface p-1 shadow-soft">
          {(['metal', 'stone'] as const).map((k) => (
            <button key={k} role="tab" type="button" aria-selected={kind === k} onClick={() => setKind(k)} className={`relative z-10 rounded-full px-5 py-2.5 text-[13.5px] font-medium transition-colors ${kind === k ? 'text-[#f8f5ef]' : 'text-muted hover:text-ink'}`}>
              {kind === k && <motion.span layoutId="lab-tab" className="absolute inset-0 -z-10 rounded-full bg-[#16120c]" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
              {k === 'metal' ? `${METALS.length} metals` : `${STONES.length} gemstones`}
            </button>
          ))}
        </div>

        <div role="radiogroup" aria-label={kind === 'metal' ? 'Metals' : 'Gemstones'} className="grid gap-2">
          {list.map((x, i) => {
            const on = key === x.id;
            const sub = 'roughness' in x ? finish(x.roughness) : `Refractive index ${x.ior.toFixed(2)}`;
            return (
              <motion.button
                key={`${kind}-${x.id}`}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => (kind === 'metal' ? setMetal(x.id) : setStone(x.id))}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04, duration: 0.45, ease: EASE }}
                className={`group relative flex items-center gap-4 rounded-2xl border p-2.5 pr-4 text-left transition-[border-color,background-color,box-shadow] duration-300 ${
                  on ? 'border-gold/70 bg-surface shadow-soft' : 'border-line bg-surface/60 hover:border-line-strong hover:bg-surface'
                }`}
              >
                <span className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#060607] ring-1 transition-shadow ${on ? 'ring-gold/60' : 'ring-black/5'}`}>
                  <Photo id={x.id} small className="h-full w-full scale-[1.35] transition-transform duration-500 group-hover:scale-[1.5]" />
                </span>
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="font-serif text-[19px] leading-tight">{x.label}</span>
                  <span className="text-[12.5px] text-muted">{sub}</span>
                </span>
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border transition-all duration-300 ${on ? 'border-transparent bg-[#16120c] text-gold-hi' : 'border-line-strong text-transparent group-hover:text-muted'}`}>
                  <I.check width={13} height={13} />
                </span>
              </motion.button>
            );
          })}
        </div>

        <p className="m-0 flex gap-3 rounded-2xl border border-line bg-surface/60 p-4 text-[13.5px] leading-relaxed text-muted">
          <I.layers width={18} height={18} className="mt-0.5 shrink-0 text-gold" />
          Buyers switch between the options you allow, right inside the 3D view. Lock any part to one colour for two-tone pieces, such as white gold prongs on a rose gold band.
        </p>
      </div>
    </div>
  );
}
