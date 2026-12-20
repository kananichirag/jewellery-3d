import { Reveal, WordReveal } from '@/components/motion/Reveal';

type Part = string | { text: string; className?: string; br?: boolean };

/** Section heading: eyebrow, word-by-word serif title, optional lede. */
export function SectionHead({
  eyebrow,
  title,
  lede,
  center = false,
  className = '',
  as = 'h2',
}: {
  eyebrow?: string;
  title: Part[];
  lede?: React.ReactNode;
  center?: boolean;
  className?: string;
  as?: 'h1' | 'h2';
}) {
  return (
    <div className={`grid gap-5 ${center ? 'mx-auto max-w-3xl justify-items-center text-center' : 'max-w-2xl'} ${className}`}>
      {eyebrow && (
        <Reveal y={10}>
          <span className="eyebrow-line">{eyebrow}</span>
        </Reveal>
      )}
      <WordReveal
        as={as}
        parts={title}
        className={`m-0 font-serif font-display leading-[1.05] tracking-[-0.02em] ${as === 'h1' ? 'text-[clamp(38px,5.8vw,80px)]' : 'text-[clamp(32px,4.2vw,56px)]'}`}
      />
      {lede && (
        <Reveal delay={0.15} y={14}>
          <p className="m-0 text-[clamp(15.5px,1.4vw,18px)] leading-relaxed text-muted">{lede}</p>
        </Reveal>
      )}
    </div>
  );
}

/** Italic gold phrase inside a heading. */
export const gold = (text: string, br = false): Part => ({ text, className: 'italic text-gold-grad', br });
/** Prismatic phrase inside a heading (dark sections only). */
export const fire = (text: string, br = false): Part => ({ text, className: 'italic text-fire', br });

/** CSS phone frame around a screenshot (the img is padded down so the notch never covers the app's own header). */
export function Phone({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  return (
    <div className={`relative mx-auto aspect-[750/1520] w-full max-w-[300px] rounded-[44px] bg-[#0d0d10] p-[10px] shadow-[0_50px_100px_-40px_rgba(30,20,5,0.6),inset_0_0_0_1.5px_rgba(255,255,255,0.12)] ${className}`}>
      <div className="absolute left-1/2 top-[18px] z-10 h-[22px] w-[92px] -translate-x-1/2 rounded-full bg-black" />
      <img src={src} alt={alt} width={750} height={1520} loading="lazy" decoding="async" className="block h-full w-full rounded-[34px] bg-white object-cover object-top pt-[34px]" />
    </div>
  );
}

type IconComp = (p: React.SVGProps<SVGSVGElement>) => React.ReactNode;

/**
 * Icon set in a small onyx "jewel" tile: a gold gradient hairline (a masked border, so it follows the radius), a
 * soft highlight along the top edge and a champagne icon. Same look on ivory and on dark sections.
 */
export function IconBadge({ icon: Icon, size = 'md', className = '' }: { icon: IconComp; size?: 'md' | 'lg'; className?: string }) {
  const box = size === 'lg' ? 'h-14 w-14 rounded-2xl' : 'h-11 w-11 rounded-[14px]';
  const px = size === 'lg' ? 24 : 19;
  return (
    <span
      className={`relative grid shrink-0 place-items-center bg-[linear-gradient(150deg,#2b2318_0%,#120f0b_55%,#1c1610_100%)] text-[#f1dcab] shadow-[inset_0_1px_0_rgba(255,240,210,0.16),0_12px_26px_-14px_rgba(40,28,10,0.6)] ${box} ${className}`}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] p-px [background:linear-gradient(145deg,rgba(243,224,179,0.85),rgba(212,178,122,0.08)_45%,rgba(212,178,122,0.55))] [mask:linear-gradient(#000_0_0)_content-box_exclude,linear-gradient(#000_0_0)]"
      />
      <Icon width={px} height={px} className="relative drop-shadow-[0_0_8px_rgba(241,220,171,0.35)]" />
    </span>
  );
}
