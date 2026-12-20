'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { LineChart, Legend } from '@/components/Charts';
import { I } from '@/components/Icons';
import { ago, api, compact } from '@/lib/api';
import { fmtBytes, fmtUptime } from '@/lib/admin';

interface Overview {
  totals: { users: number; businesses: number; suspended: number; designs: number; live: number; failed: number; processing: number; views30: number; enquiries30: number; viewsToday: number; storageBytes: number };
  series: { date: string; signups: number; views: number; enquiries: number }[];
  topBusinesses: { id: string; name: string; views: number }[];
  failures: { id: string; title: string; error: string; business: string; at: string }[];
  system: { api: boolean; mongo: boolean; redis: boolean; queue: { waiting: number; active: number; failed: number }; uptimeSec: number; memoryMb: number; node: string };
}

const SERIES = [
  { label: 'Viewer sessions', color: 'var(--chart-1)' },
  { label: 'Sign-ups', color: 'var(--chart-3)' },
];

export default function AdminOverview() {
  const [o, setO] = useState<Overview | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    const load = () => api<Overview>('/admin/overview').then(setO).catch((e) => setErr(e.message));
    load();
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, []);

  const t = o?.totals;
  const health = o
    ? [
        { k: 'API', ok: o.system.api, v: `up ${fmtUptime(o.system.uptimeSec)}` },
        { k: 'MongoDB', ok: o.system.mongo, v: o.system.mongo ? 'connected' : 'down' },
        { k: 'Redis', ok: o.system.redis, v: o.system.redis ? 'connected' : 'down' },
        { k: 'Worker queue', ok: o.system.queue.failed === 0, v: `${o.system.queue.waiting} waiting · ${o.system.queue.active} active · ${o.system.queue.failed} failed` },
        { k: 'Storage', ok: true, v: fmtBytes(t!.storageBytes) },
        { k: 'Memory', ok: o.system.memoryMb < 1500, v: `${o.system.memoryMb} MB · Node ${o.system.node}` },
      ]
    : [];

  return (
    <>
      <div className="ph">
        <div>
          <span className="eyebrow">Platform</span>
          <h1>Admin dashboard</h1>
          <p>Overview and key metrics · last 30 days</p>
        </div>
      </div>
      {err && <p className="error">{err}</p>}

      <div className="kpis">
        <div className="kpi"><span className="ico"><I.users width={19} /></span><span className="v">{t ? compact(t.users) : '—'}</span><span className="k">Users · {t?.businesses ?? '—'} businesses</span></div>
        <div className="kpi"><span className="ico"><I.gem width={19} /></span><span className="v">{t ? compact(t.designs) : '—'}</span><span className="k">Designs · {t?.live ?? '—'} live</span></div>
        <div className="kpi"><span className="ico"><I.eye width={19} /></span><span className="v">{t ? compact(t.views30) : '—'}</span><span className="k">Viewer sessions · {t?.viewsToday ?? '—'} today</span></div>
        <div className="kpi"><span className="ico"><I.whatsapp width={19} /></span><span className="v">{t ? compact(t.enquiries30) : '—'}</span><span className="k">WhatsApp enquiries</span></div>
      </div>

      <div className="cols-2" style={{ marginBottom: 18 }}>
        <div className="panel">
          <div className="panel-head"><h3>Growth overview</h3><Legend series={SERIES} /></div>
          {o ? (
            <LineChart dates={o.series.map((s) => s.date)} series={[{ ...SERIES[0]!, values: o.series.map((s) => s.views) }, { ...SERIES[1]!, values: o.series.map((s) => s.signups) }]} />
          ) : <div style={{ height: 240 }} />}
        </div>
        <div className="panel">
          <div className="panel-head"><h3>Top jewellers</h3><Link href="/admin/businesses" className="linkish">All <I.arrow width={14} /></Link></div>
          {o && o.topBusinesses.length === 0 && <p className="muted small">No viewer sessions yet.</p>}
          <div className="top-list">
            {o?.topBusinesses.map((b, i) => (
              <div key={b.id} className="top-row">
                <span className="rank">{i + 1}</span>
                <span className="avatar sm">{b.name[0]?.toUpperCase()}</span>
                <span className="name">{b.name}</span>
                <span className="muted">{compact(b.views)} views</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="cols-2">
        <div className="panel">
          <div className="panel-head"><h3>Recent processing failures</h3><Link href="/admin/designs?status=failed" className="linkish">All <I.arrow width={14} /></Link></div>
          {o && o.failures.length === 0 ? (
            <p className="muted small" style={{ margin: 0 }}><I.check /> No failed designs.</p>
          ) : (
            <div className="tbl-wrap">
              <table className="tbl">
                <thead><tr><th>Design</th><th>Business</th><th>Error</th><th>When</th></tr></thead>
                <tbody>
                  {o?.failures.map((f) => (
                    <tr key={f.id}><td>{f.title}</td><td>{f.business}</td><td className="small" style={{ color: 'var(--err)', maxWidth: 280 }}>{f.error}</td><td className="small muted">{ago(f.at)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="panel">
          <div className="panel-head"><h3>System health</h3></div>
          <div className="health">
            {health.map((h) => (
              <div key={h.k} className="h-tile">
                <span className={`h-dot ${h.ok ? 'ok' : 'bad'}`} />
                <div><b>{h.k}</b><small>{h.v}</small></div>
              </div>
            ))}
          </div>
          {t && (t.processing > 0 || t.suspended > 0) && (
            <p className="small muted" style={{ marginBottom: 0 }}>{t.processing} designs processing · {t.suspended} businesses suspended</p>
          )}
        </div>
      </div>
    </>
  );
}
