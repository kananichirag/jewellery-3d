import { useId, type HTMLAttributes } from 'react';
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

/* Round brilliant seen from above, in a 40×40 box: an octagonal table, 8 star facets, 8 kite (bezel) facets and 16
 * upper-girdle facets. Computed once; each facet gets a light or shadow wash so the stone sparkles in any colour. */
const P = (deg: number, r: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return `${(20 + r * Math.cos(a)).toFixed(2)},${(20 + r * Math.sin(a)).toFixed(2)}`;
};
const K = [0, 1, 2, 3, 4, 5, 6, 7];
const T = (k: number) => P(22.5 + 45 * k, 8.6); // table corners
const S = (k: number) => P(45 * k, 13.6); // star points
const G = (k: number) => P(22.5 + 45 * k, 19.6); // girdle, opposite each table corner
const H = (k: number) => P(45 * k, 19.6); // girdle, opposite each star point
const BRILLIANT = {
  table: K.map(T).join(' '),
  stars: K.map((k) => [`${T((k + 7) % 8)} ${S(k)} ${T(k)}`, k % 2 ? 'rgba(255,255,255,.42)' : 'rgba(255,255,255,.08)']),
  kites: K.map((k) => [`${T(k)} ${S(k)} ${G(k)} ${S((k + 1) % 8)}`, k % 2 ? 'rgba(0,0,0,.22)' : 'rgba(255,255,255,.26)']),
  girdle: K.flatMap((k) => [
    [`${S(k)} ${G((k + 7) % 8)} ${H(k)}`, k % 2 ? 'rgba(255,255,255,.3)' : 'rgba(0,0,0,.3)'],
    [`${S(k)} ${H(k)} ${G(k)}`, k % 2 ? 'rgba(0,0,0,.18)' : 'rgba(255,255,255,.18)'],
  ]),
};

/** Faceted gem: top view of a round brilliant in the stone's colour. */
export function StoneSwatch({ id, size = 34, selected, style, ...rest }: DivProps & { id: string }) {
  const s = stoneById(id);
  // Unique per instance: a page can hold several copies of the same stone (e.g. a hidden mobile duplicate), and a
  // shared id would make every copy paint with the first one's gradient, which renders nothing when that copy is hidden.
  const gid = `sg${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <span {...rest} style={{ display: 'inline-block', borderRadius: '50%', flex: 'none', transition: 'box-shadow .25s', ...ring(selected, size), ...style }}>
      <svg width={size} height={size} viewBox="0 0 40 40" style={{ display: 'block', borderRadius: '50%' }} aria-hidden>
        <defs>
          <radialGradient id={gid} cx="0.38" cy="0.32" r="0.78">
            <stop offset="0" stopColor={shade(s.swatch, 0.75)} />
            <stop offset="0.35" stopColor={shade(s.swatch, 0.2)} />
            <stop offset="0.75" stopColor={s.swatch} />
            <stop offset="1" stopColor={shade(s.swatch, -0.5)} />
          </radialGradient>
        </defs>
        <circle cx="20" cy="20" r="20" fill={`url(#${gid})`} />
        <g stroke="rgba(255,255,255,.38)" strokeWidth="0.35" strokeLinejoin="round">
          {BRILLIANT.girdle.map(([pts, f]) => <polygon key={pts} points={pts} fill={f} />)}
          {BRILLIANT.kites.map(([pts, f]) => <polygon key={pts} points={pts} fill={f} />)}
          {BRILLIANT.stars.map(([pts, f]) => <polygon key={pts} points={pts} fill={f} />)}
          <polygon points={BRILLIANT.table} fill="rgba(255,255,255,.16)" />
        </g>
        {/* glint */}
        <path d="M13 9.5l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9z" fill="#fff" opacity=".9" />
      </svg>
    </span>
  );
}
