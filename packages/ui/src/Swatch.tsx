import type { HTMLAttributes } from 'react';
import { metalById, stoneById } from '@j3d/shared';

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt)));
  return `rgb(${f(n >> 16)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`;
}

type DivProps = HTMLAttributes<HTMLSpanElement> & { size?: number; selected?: boolean; draggable?: boolean };

const ring = (selected?: boolean, size = 34) => ({
  boxShadow: selected
    ? `0 0 0 2px var(--bg, #0c0c0e), 0 0 0 3.5px var(--gold, #d4b27a), 0 6px 18px -6px rgba(212,178,122,.6)`
    : `0 0 0 1px rgba(255,255,255,.12), 0 4px 12px -4px rgba(0,0,0,.6)`,
  width: size,
  height: size,
});

/** Polished-metal sphere. */
export function MetalSwatch({ id, size = 34, selected, style, ...rest }: DivProps & { id: string }) {
  const m = metalById(id);
  return (
    <span
      {...rest}
      style={{
        display: 'inline-block',
        borderRadius: '50%',
        flex: 'none',
        transition: 'box-shadow .25s, transform .25s',
        background: `radial-gradient(circle at 32% 28%, #fff 0%, ${shade(m.swatch, 0.55)} 14%, ${m.swatch} 42%, ${shade(m.swatch, -0.45)} 78%, ${shade(m.swatch, -0.2)} 100%)`,
        ...ring(selected, size),
        ...style,
      }}
    />
  );
}

/** Faceted gem (top view of a round brilliant). */
export function StoneSwatch({ id, size = 34, selected, style, ...rest }: DivProps & { id: string }) {
  const s = stoneById(id);
  const dark = shade(s.swatch, -0.55);
  return (
    <span {...rest} style={{ display: 'inline-block', borderRadius: '50%', flex: 'none', transition: 'box-shadow .25s', ...ring(selected, size), ...style }}>
      <svg width={size} height={size} viewBox="0 0 40 40" style={{ display: 'block', borderRadius: '50%' }}>
        <defs>
          <radialGradient id={`g-${id}`} cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="#fff" />
            <stop offset="0.25" stopColor={shade(s.swatch, 0.35)} />
            <stop offset="0.7" stopColor={s.swatch} />
            <stop offset="1" stopColor={dark} />
          </radialGradient>
        </defs>
        <circle cx="20" cy="20" r="20" fill={`url(#g-${id})`} />
        <g stroke="rgba(255,255,255,.55)" strokeWidth="0.7" fill="none">
          <polygon points="20,9 27.8,12.2 31,20 27.8,27.8 20,31 12.2,27.8 9,20 12.2,12.2" />
          <path d="M20 0v9M40 20h-9M20 40v-9M0 20h9M5.9 5.9l6.3 6.3M34.1 5.9l-6.3 6.3M34.1 34.1l-6.3-6.3M5.9 34.1l6.3-6.3" />
          <path d="M20 9l7.8 11L20 31 12.2 20z" opacity=".6" />
        </g>
        <path d="M12 9l4 2-4 2z" fill="#fff" opacity=".7" />
      </svg>
    </span>
  );
}
