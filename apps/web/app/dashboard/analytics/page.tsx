'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { LogoMark } from '@j3d/ui';
import { Bars, LineChart, Legend } from '@/components/Charts';
import { Segmented } from '@/components/Segmented';
import { I } from '@/components/Icons';
import { api, compact } from '@/lib/api';
import { pct, type Analytics } from '@/lib/analytics';
import { API, BRAND } from '@/lib/config';

const SERIES = [
  { label: 'Views', color: 'var(--chart-1)' },
  { label: 'WhatsApp enquiries', color: 'var(--chart-2)' },
];
const DEVICE: Record<string, string> = { mobile: 'Phone', desktop: 'Computer', tablet: 'Tablet', unknown: 'Other' };

export default function AnalyticsPage() {
  const [days, setDays] = useState(30);
  const [a, setA] = useState<Analytics | null>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    setErr('');
    api<Analytics>(`/analytics?days=${days}`).then(setA).catch((e) => setErr(e.message));
  }, [days]);

  const devices = a ? Object.entries(a.devices).sort((x, y) => y[1] - x[1]).map(([k, v]) => ({ label: DEVICE[k] ?? k, value: v })) : [];
  const avg = a ? a.totals.views / a.days : 0;

  return (
    <>
      <div className="ph">
        <div>
          <span className="eyebrow">Insights</span>
          <h1>Analytics</h1>
          <p>How buyers interact with your 360° links.</p>
        </div>
        <span className="spacer" />
        <Segmented
          label="Date range"
          value={String(days)}
          onChange={(v) => setDays(Number(v))}
          options={['7', '30', '90'].map((d) => ({ value: d, label: `${d} days` }))}
        />
      </div>
      {err && <p className="error">{err}</p>}

      <div className="kpis">
        <div className="kpi"><span className="ico"><I.eye width={19} /></span><span className="v">{a ? compact(a.totals.views) : '—'}</span><span className="k">Views</span></div>
        <div className="kpi"><span className="ico"><I.whatsapp width={19} /></span><span className="v">{a ? compact(a.totals.enquiries) : '—'}</span><span className="k">WhatsApp enquiries</span></div>
        <div className="kpi"><span className="ico"><I.percent width={19} /></span><span className="v">{a ? pct(a.totals.conversion) : '—'}</span><span className="k">Conversion rate</span></div>
        <div className="kpi"><span className="ico"><I.pulse width={19} /></span><span className="v">{a ? (avg >= 10 ? Math.round(avg) : avg.toFixed(1)) : '—'}</span><span className="k">Average views per day</span></div>
      </div>

      <div className="cols-2" style={{ marginBottom: 18 }}>
        <div className="panel">
          <div className="panel-head">
            <h3>Views and enquiries</h3>
            <Legend series={SERIES} />
          </div>
          {a ? (
            <LineChart dates={a.series.map((s) => s.date)} series={[{ ...SERIES[0]!, values: a.series.map((s) => s.views) }, { ...SERIES[1]!, values: a.series.map((s) => s.enquiries) }]} />
          ) : (
            <div style={{ height: 240 }} />
          )}
        </div>
        <div className="panel">
          <div className="panel-head"><h3>Devices</h3></div>
          {devices.length ? <Bars rows={devices} /> : <p className="muted small">No views in this period yet.</p>}
          <p className="small muted" style={{ marginTop: 22, marginBottom: 0 }}>
            Most buyers open links from WhatsApp on their phone. Keep the first view simple: one main metal and your best stone.
          </p>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head"><h3>By design</h3></div>
        {a && a.designs.length === 0 ? (
          <div className="empty-row">
            <LogoMark size={40} letter={BRAND} />
            <p>No designs yet. <Link href="/dashboard/upload" className="linkish">Upload one</Link></p>
          </div>
        ) : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr><th>Design</th><th>Status</th><th className="num">Views</th><th className="num">Enquiries</th><th className="num">Conversion</th></tr>
              </thead>
              <tbody>
                {a?.designs.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <Link href={`/dashboard/designs/${d.id}`} className="cell-main">
                        {d.hasThumbnail
                          // eslint-disable-next-line @next/next/no-img-element
                          ? <img className="mini-thumb" src={`${API}/designs/${d.id}/thumbnail`} alt="" />
                          : <span className="mini-thumb none"><LogoMark size={20} letter={BRAND} /></span>}
                        <b>{d.title}</b>
                      </Link>
                    </td>
                    <td><span className={`dot-status ${d.status}`}>{d.status === 'published' ? 'Live' : d.status[0]!.toUpperCase() + d.status.slice(1)}</span></td>
                    <td className="num">{d.views}</td>
                    <td className="num">{d.enquiries}</td>
                    <td className="num">{d.views ? pct(d.conversion) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
