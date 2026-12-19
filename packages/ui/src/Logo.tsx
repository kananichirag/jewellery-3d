import { useId, type CSSProperties } from 'react';

/** Facetra mark: a brilliant-cut diamond drawn in champagne-gold facets, with a single sparkle. */
export function LogoMark({ size = 32, style }: { size?: number; style?: CSSProperties }) {
  // useId gives the same id on server and client (a module counter caused a hydration mismatch)
  const id = `fg${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" style={style} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6e6bd" />
          <stop offset="0.45" stopColor="#d4b27a" />
          <stop offset="1" stopColor="#9a7740" />
        </linearGradient>
      </defs>
      <g fill="none" stroke={`url(#${id})`} strokeLinejoin="round" strokeLinecap="round">
        {/* outline */}
        <path d="M15 9h18l11 10L24 43 4 19z" strokeWidth="2.2" />
        {/* girdle + crown facets */}
        <path d="M4 19h40M15 9l-3 10M33 9l3 10M15 9l9 10 9-10" strokeWidth="1.3" />
        {/* pavilion facets */}
        <path d="M12 19l12 24M36 19L24 43M24 19v24" strokeWidth="1.1" opacity="0.75" />
      </g>
      {/* sparkle */}
      <path d="M41 3.5l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6-2.6-.9 2.6-.9z" fill="#f6e6bd" />
    </svg>
  );
}

export function Logo({ name = 'Facetra', size = 30, tagline }: { name?: string; size?: number; tagline?: string }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: size * 0.32 }}>
      <LogoMark size={size} />
      <span style={{ display: 'grid', lineHeight: 1 }}>
        <span
          style={{
            fontFamily: 'var(--serif)',
            fontWeight: 600,
            fontSize: size * 0.72,
            letterSpacing: '0.28em',
            textTransform: 'uppercase',
            color: 'var(--ink)',
            paddingLeft: '0.05em',
          }}
        >
          {name}
        </span>
        {tagline && (
          <span style={{ fontSize: size * 0.27, letterSpacing: '0.34em', textTransform: 'uppercase', color: 'var(--gold)', marginTop: size * 0.16 }}>
            {tagline}
          </span>
        )}
      </span>
    </span>
  );
}
