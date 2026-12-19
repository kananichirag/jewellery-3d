import { useId } from 'react';

/** Large brilliant-cut diamond in thin champagne-gold lines (dashboard welcome). */
export function DiamondArt({ width = 260, className }: { width?: number; className?: string }) {
  const id = `d${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg className={className} width={width} height={width * 0.72} viewBox="0 0 260 188" fill="none" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6e6bd" />
          <stop offset=".5" stopColor="#d4b27a" />
          <stop offset="1" stopColor="#8a6a38" />
        </linearGradient>
        <radialGradient id={`${id}g`} cx=".5" cy=".35" r=".6">
          <stop offset="0" stopColor="#d4b27a" stopOpacity=".22" />
          <stop offset="1" stopColor="#d4b27a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="130" cy="70" rx="130" ry="80" fill={`url(#${id}g)`} />
      <g stroke={`url(#${id})`} strokeLinejoin="round" strokeLinecap="round">
        {/* outline: table, crown, girdle, pavilion */}
        <path d="M82 18h96l52 42-100 120L30 60z" strokeWidth="1.8" />
        <path d="M30 60h200" strokeWidth="1.3" />
        {/* crown facets */}
        <path d="M82 18l-18 42M178 18l18 42M82 18l26 42M178 18l-26 42M108 60l22-42 22 42M64 60l18-42M130 18v0" strokeWidth=".9" opacity=".85" />
        <path d="M82 18L48 46M178 18l34 28M108 60l22-24 22 24" strokeWidth=".7" opacity=".6" />
        {/* pavilion facets */}
        <path d="M64 60l66 120M196 60L130 180M108 60l22 120M152 60l-22 120M30 60l100 120M230 60L130 180" strokeWidth=".8" opacity=".7" />
      </g>
      {/* sparkles */}
      <path d="M222 10l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#f6e6bd" />
      <path d="M40 22l1.2 3.4 3.4 1.2-3.4 1.2-1.2 3.4-1.2-3.4-3.4-1.2 3.4-1.2z" fill="#f6e6bd" opacity=".7" />
    </svg>
  );
}

/** A ring drawn as a fine wireframe "blueprint" (upload page art). */
export function RingBlueprint({ width = 360 }: { width?: number }) {
  const id = `r${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const meridians = Array.from({ length: 28 }, (_, i) => i);
  return (
    <svg width={width} height={width} viewBox="0 0 360 360" fill="none" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e6e8ee" />
          <stop offset=".6" stopColor="#9aa0ab" />
          <stop offset="1" stopColor="#5d626b" />
        </linearGradient>
      </defs>
      <g stroke={`url(#${id})`} strokeWidth=".7" opacity=".85" transform="rotate(-18 180 200)">
        {/* band: outer + inner rims and wireframe meridians across the tube */}
        <ellipse cx="180" cy="215" rx="118" ry="128" strokeWidth="1.2" />
        <ellipse cx="180" cy="215" rx="98" ry="108" strokeWidth="1.1" />
        <ellipse cx="180" cy="215" rx="108" ry="118" opacity=".55" />
        {meridians.map((i) => {
          const a = (i / meridians.length) * Math.PI * 2;
          const x1 = 180 + 98 * Math.sin(a), y1 = 215 - 108 * Math.cos(a);
          const x2 = 180 + 118 * Math.sin(a), y2 = 215 - 128 * Math.cos(a);
          return <path key={i} d={`M${x1.toFixed(1)},${y1.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)}`} opacity=".7" />;
        })}
        {/* head: basket + diamond */}
        <path d="M150 92l-6-26M210 92l6-26M162 90l-3-24M198 90l3-24" strokeWidth="1" />
        <path d="M136 66h88l16 14-60 50-60-50z" strokeWidth="1.2" />
        <path d="M120 80h120M136 66l16 14 28-14 28 14 16-14M152 80l28 50M208 80l-28 50M180 66v64" opacity=".8" />
        <path d="M148 52h64l12 14h-88z" strokeWidth="1" />
        <path d="M148 52l8 14M212 52l-8 14M164 52l16 14 16-14" opacity=".7" />
      </g>
    </svg>
  );
}
