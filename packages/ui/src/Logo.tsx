import { useId, type CSSProperties } from 'react';

/*
 * GemOrbi mark: a brilliant-cut gem in profile, circled by a tilted orbit ring that carries a small light (Orbi).
 * The ring is drawn in two halves, the far half behind the gem and the near half in front, so it reads as a real
 * orbit, the 360° turn a buyer gives the piece. Facets are lit from the top left in champagne gold, so the mark
 * works on both the ivory and the onyx scheme. app/icon.svg and the generated PNG icons use the bolder `favicon`
 * geometry of the same drawing.
 */
type Pt = readonly [number, number];
const TONES = ['#fff6dc', '#f1d79f', '#d9b472', '#b08640', '#7a5623'];

const GEOMETRY = {
  // [tableLeft, tableRight, girdle x5, culet], orbit [cx, cy, rx, ry, rotation, light angle, stroke]
  mark: { t: [[17.8, 12], [30.2, 12]] as Pt[], g: [9.5, 16.8, 24, 31.2, 38.5], gy: 19.5, c: [24, 37] as Pt, o: [24, 24.5, 21.5, 10, -26, 32, 2] },
  favicon: { t: [[16.5, 10.5], [31.5, 10.5]] as Pt[], g: [7.5, 16, 24, 32, 40.5], gy: 19, c: [24, 39.5] as Pt, o: [24, 24.5, 22, 9.5, -26, 32, 2.8] },
} as const;

/** Facets of the gem: [points, tone index]. */
function facets(v: 'mark' | 'favicon') {
  const { t, g, gy, c } = GEOMETRY[v];
  const [T1, T2] = t as Pt[];
  const G = g.map((x) => [x, gy] as Pt);
  const [g0, g1, g2, g3, g4] = G as [Pt, Pt, Pt, Pt, Pt];
  const list: [Pt[], number][] = [
    [[T1!, g0, g1], 1], [[T1!, g1, g2], 0], [[T1!, T2!, g2], 0], [[T2!, g2, g3], 2], [[T2!, g3, g4], 3],
    [[g0, g1, c], 2], [[g1, g2, c], 1], [[g2, g3, c], 3], [[g3, g4, c], 4],
  ];
  const outline = [T1!, T2!, g4, c, g0].map((p) => p.join(',')).join(' ');
  return { list, T1: T1!, T2: T2!, outline };
}

export function LogoMark({ size = 32, variant = 'mark', style, title }: { size?: number; variant?: 'mark' | 'favicon'; style?: CSSProperties; title?: string }) {
  // useId gives the same id on server and client (a module counter caused a hydration mismatch)
  const id = `lm${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const { list, T1, T2, outline } = facets(variant);
  const [cx, cy, rx, ry, rot, deg, w] = GEOMETRY[variant].o;
  const a = (deg * Math.PI) / 180;
  const dx = +(rx * Math.cos(a)).toFixed(2);
  const dy = +(ry * Math.sin(a)).toFixed(2);
  const ring = `translate(${cx} ${cy}) rotate(${rot})`;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" style={style} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <linearGradient id={`${id}o`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#b8904f" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="#e6c88e" />
          <stop offset="1" stopColor="#c39a55" />
        </linearGradient>
        <radialGradient id={`${id}d`}>
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#fbe8bb" />
          <stop offset="1" stopColor="#d4ad66" />
        </radialGradient>
      </defs>
      {/* far half of the orbit, behind the gem */}
      <path transform={ring} d={`M${-rx} 0A${rx} ${ry} 0 0 1 ${rx} 0`} fill="none" stroke={`url(#${id}o)`} strokeWidth={w * 0.7} strokeLinecap="round" opacity="0.7" />
      <g strokeLinejoin="round" stroke="#fff3d6" strokeWidth="0.4" strokeOpacity="0.55">
        {list.map(([pts, tone], i) => (
          <polygon key={i} points={pts.map((p) => p.join(',')).join(' ')} fill={TONES[tone]} />
        ))}
      </g>
      {/* thin antique-gold edge, so the pale crown still holds its shape on ivory */}
      <polygon points={outline} fill="none" stroke="#8a6630" strokeWidth="0.7" strokeLinejoin="round" strokeOpacity="0.85" />
      <path d={`M${T1[0] + 1.2} ${T1[1] + 1.1}H${T2[0] - 1.2}`} stroke="#fffaf0" strokeWidth="0.9" strokeLinecap="round" opacity="0.9" />
      {/* near half of the orbit and its light */}
      <g transform={ring}>
        <path d={`M${-rx} 0A${rx} ${ry} 0 0 0 ${rx} 0`} fill="none" stroke={`url(#${id}o)`} strokeWidth={w} strokeLinecap="round" />
        <circle cx={dx} cy={dy} r={w * 2.2} fill="#f6dfa8" opacity="0.25" />
        <circle cx={dx} cy={dy} r={w * 1.3} fill={`url(#${id}d)`} />
      </g>
    </svg>
  );
}

/** "GemOrbi" → ["Gem", "Orbi"]: a camel-case name is split so the second word can be set in gold italic. */
function splitName(name: string): [string, string] {
  const m = /^(.+?[a-z])([A-Z].*)$/.exec(name);
  return m ? [m[1]!, m[2]!] : [name, ''];
}

/**
 * Mark + wordmark: the name in the display serif, the second word (Orbi) in gold italic; the optional tagline under
 * it in small spaced capitals of the text face. Colours come from the theme variables, so it works on both schemes.
 */
export function Logo({ name = 'GemOrbi', size = 30, tagline }: { name?: string; size?: number; tagline?: string }) {
  const [first, second] = splitName(name);
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: size * 0.22 }}>
      <LogoMark size={size * 1.55} />
      <span style={{ display: 'grid', lineHeight: 1, justifyItems: 'start', gap: size * 0.18 }}>
        <span style={{ fontFamily: 'var(--serif)', fontWeight: 420, fontSize: size * 0.92, letterSpacing: '-0.01em', color: 'var(--ink)', whiteSpace: 'nowrap' }}>
          {first}
          {second && <span style={{ fontStyle: 'italic', color: 'var(--gold)' }}>{second}</span>}
        </span>
        {tagline && (
          <span
            style={{
              fontFamily: 'var(--sans)',
              fontWeight: 600,
              fontSize: Math.max(8, size * 0.24),
              letterSpacing: '0.32em',
              marginRight: '-0.32em',
              textTransform: 'uppercase',
              color: 'var(--gold)',
              whiteSpace: 'nowrap',
            }}
          >
            {tagline}
          </span>
        )}
      </span>
    </span>
  );
}
