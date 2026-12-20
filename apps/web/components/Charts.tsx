'use client';
import { useId, useState } from 'react';

export interface Series {
  label: string;
  color: string;
  values: number[];
}

const niceMax = (v: number) => {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
};
const shortDate = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

/** Series colours may be CSS variables (e.g. `var(--chart-1)`): they are applied through `style`, so they follow the theme.
 * Smooth multi-line chart with a soft gold area under the first series and a hover read-out. */
export function LineChart({ dates, series, height = 240 }: { dates: string[]; series: Series[]; height?: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [hover, setHover] = useState<number | null>(null);
  const W = 760, H = height, L = 36, R = 12, T = 12, B = 28;
  const max = niceMax(Math.max(1, ...series.flatMap((s) => s.values)));
  const n = dates.length;
  const x = (i: number) => L + (n <= 1 ? 0 : (i / (n - 1)) * (W - L - R));
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const path = (vals: number[]) =>
    vals
      .map((v, i) => {
        if (i === 0) return `M${x(0)},${y(v)}`;
        const cx = (x(i - 1) + x(i)) / 2;
        return `C${cx},${y(vals[i - 1]!)} ${cx},${y(v)} ${x(i)},${y(v)}`;
      })
      .join(' ');
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f));
  const labelEvery = Math.max(1, Math.ceil(n / 6));

  return (
    <svg
      className="chart"
      viewBox={`0 0 ${W} ${H}`}
      onMouseLeave={() => setHover(null)}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const px = ((e.clientX - r.left) / r.width) * W;
        setHover(Math.max(0, Math.min(n - 1, Math.round(((px - L) / (W - L - R)) * (n - 1)))));
      }}
      role="img"
      aria-label={series.map((s) => `${s.label}: ${s.values.reduce((a, b) => a + b, 0)} total`).join(', ')}
    >
      <defs>
        <linearGradient id={`a${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: series[0]?.color }} stopOpacity=".28" />
          <stop offset="1" style={{ stopColor: series[0]?.color }} stopOpacity="0" />
        </linearGradient>
      </defs>
      <g className="chart-grid">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} />
            <text x={L - 8} y={y(t) + 3.5} textAnchor="end">{t >= 1000 ? `${t / 1000}k` : t}</text>
          </g>
        ))}
      </g>
      {dates.map((d, i) =>
        i % labelEvery === 0 || i === n - 1 ? (
          <text key={d} x={x(i)} y={H - 8} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}>{shortDate(d)}</text>
        ) : null,
      )}
      {series[0] && <path d={`${path(series[0].values)} L${x(n - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill={`url(#a${uid})`} />}
      {series.map((s) => (
        <path key={s.label} d={path(s.values)} fill="none" style={{ stroke: s.color }} strokeWidth="2" strokeLinecap="round" />
      ))}
      {hover !== null && (
        <g>
          <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} style={{ stroke: 'var(--line-strong)' }} strokeDasharray="3 3" />
          {series.map((s) => <circle key={s.label} cx={x(hover)} cy={y(s.values[hover] ?? 0)} r="4" style={{ fill: 'var(--bg)', stroke: s.color }} strokeWidth="2" />)}
          <g transform={`translate(${Math.min(x(hover) + 10, W - 150)},${T + 4})`}>
            <rect width="140" height={22 + series.length * 18} rx="8" style={{ fill: 'var(--tip-bg)', stroke: 'var(--line-strong)' }} />
            <text x="10" y="16" style={{ fill: 'var(--ink)' }}>{shortDate(dates[hover]!)}</text>
            {series.map((s, k) => (
              <text key={s.label} x="10" y={34 + k * 18}>
                <tspan style={{ fill: s.color }}>● </tspan>
                {s.label}: <tspan style={{ fill: 'var(--ink)' }}>{s.values[hover]}</tspan>
              </text>
            ))}
          </g>
        </g>
      )}
    </svg>
  );
}

export function Legend({ series }: { series: { label: string; color: string }[] }) {
  return (
    <div className="legend">
      {series.map((s) => (
        <span key={s.label}><i style={{ background: s.color }} />{s.label}</span>
      ))}
    </div>
  );
}

/** Horizontal bars, e.g. devices. */
export function Bars({ rows }: { rows: { label: string; value: number }[] }) {
  const total = rows.reduce((a, r) => a + r.value, 0) || 1;
  return (
    <div className="bars">
      {rows.map((r) => (
        <div className="b" key={r.label}>
          <span className="muted">{r.label}</span>
          <div className="track"><div style={{ width: `${(r.value / total) * 100}%` }} /></div>
          <span style={{ textAlign: 'right' }}>{Math.round((r.value / total) * 100)}%</span>
        </div>
      ))}
    </div>
  );
}
