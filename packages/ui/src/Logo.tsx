import { useId, type CSSProperties } from 'react';

/*
 * Facetra mark: the brand's initial set in the display serif, inside an emerald-cut stone. A champagne-gold step
 * frame (lit from the top left, so the upper steps catch light and the lower ones fall into shadow) holds an onyx
 * table, like a hallmark or a signet. It reads as jewellery at any size, and the initial follows BRAND_NAME (pass
 * `letter`, or use <Logo>, which takes it from the name).
 */
const OUTER = '11,2 29,2 38,11 38,37 29,46 11,46 2,37 2,11';
const TABLE = '13,6.5 27,6.5 33.5,13 33.5,35 27,41.5 13,41.5 6.5,35 6.5,13';
const INNER = '13.8,8.3 26.2,8.3 31.7,13.8 31.7,34.2 26.2,39.7 13.8,39.7 8.3,34.2 8.3,13.8';

export function LogoMark({ size = 32, letter = 'F', style, title }: { size?: number; letter?: string; style?: CSSProperties; title?: string }) {
  // useId gives the same id on server and client (a module counter caused a hydration mismatch)
  const id = `lm${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <svg
      width={(size * 40) / 48}
      height={size}
      viewBox="0 0 40 48"
      style={style}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f7e7c1" />
          <stop offset="0.45" stopColor="#d4b27a" />
          <stop offset="1" stopColor="#8f6a33" />
        </linearGradient>
        <linearGradient id={`${id}t`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#251e15" />
          <stop offset="1" stopColor="#0b0a08" />
        </linearGradient>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fcefd0" />
          <stop offset="0.6" stopColor="#dcbc80" />
          <stop offset="1" stopColor="#a98447" />
        </linearGradient>
      </defs>
      {/* step frame */}
      <polygon points={OUTER} fill={`url(#${id}f)`} />
      <polygon points="11,2 29,2 27,6.5 13,6.5" fill="#fff3d8" opacity="0.55" />
      <polygon points="2,11 6.5,13 6.5,35 2,37" fill="#fff3d8" opacity="0.32" />
      <polygon points="38,11 33.5,13 33.5,35 38,37" fill="#4f3a1b" opacity="0.32" />
      <polygon points="11,46 29,46 27,41.5 13,41.5" fill="#4f3a1b" opacity="0.45" />
      <path d="M11 2L13 6.5M29 2L27 6.5M38 11L33.5 13M38 37L33.5 35M29 46L27 41.5M11 46L13 41.5M2 37L6.5 35M2 11L6.5 13" stroke="#fff6e0" strokeWidth="0.4" opacity="0.6" />
      {/* table + inner hairline */}
      <polygon points={TABLE} fill={`url(#${id}t)`} />
      <polygon points={INNER} fill="none" stroke={`url(#${id}f)`} strokeWidth="0.5" opacity="0.75" />
      <text
        x="20"
        y="32.6"
        textAnchor="middle"
        fill={`url(#${id}l)`}
        style={{ fontFamily: 'var(--serif, "Bodoni 72", Didot, serif)', fontStyle: 'italic', fontWeight: 500, fontSize: 23 }}
      >
        {letter.slice(0, 1).toUpperCase()}
      </text>
    </svg>
  );
}

/**
 * Mark + wordmark: the name in the display serif, in widely spaced capitals; the optional tagline under it in small
 * spaced capitals of the text face. Colours come from the theme variables, so it works on both schemes.
 */
export function Logo({ name = 'Facetra', size = 30, tagline }: { name?: string; size?: number; tagline?: string }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: size * 0.42 }}>
      <LogoMark size={size * 1.18} letter={name} />
      <span style={{ display: 'grid', lineHeight: 1, justifyItems: 'start', gap: size * 0.2 }}>
        <span
          style={{
            fontFamily: 'var(--serif)',
            fontWeight: 500,
            fontSize: size * 0.68,
            letterSpacing: '0.32em',
            marginRight: '-0.32em',
            textTransform: 'uppercase',
            color: 'var(--ink)',
          }}
        >
          {name}
        </span>
        {tagline && (
          <span
            style={{
              fontFamily: 'var(--sans)',
              fontWeight: 600,
              fontSize: Math.max(8, size * 0.26),
              letterSpacing: '0.42em',
              marginRight: '-0.42em',
              textTransform: 'uppercase',
              color: 'var(--gold)',
            }}
          >
            {tagline}
          </span>
        )}
      </span>
    </span>
  );
}
