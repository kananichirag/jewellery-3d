'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { BRAND } from '@/lib/config';
import { LogoMark } from '@j3d/ui';
import { LineChart, Legend } from '@/components/Charts';
import { AddCard, DesignCard } from '@/components/DesignCard';
import { I } from '@/components/Icons';
import { useMe } from '@/components/MeContext';
import { api, compact, type DesignListItem } from '@/lib/api';
import { pct, type Analytics } from '@/lib/analytics';

const SERIES = [
  { label: 'Views', color: '#d4b27a' },
  { label: 'WhatsApp enquiries', color: '#7fcf9a' },
];

export default function Home() {
  const { me } = useMe();
  const [designs, setDesigns] = useState<DesignListItem[] | null>(null);
  const [a, setA] = useState<Analytics | null>(null);

  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const load = async () => {
      const list = await api<DesignListItem[]>('/designs').catch(() => []);
      setDesigns(list);
      if (list.some((d) => d.status === 'processing')) t = setTimeout(load, 3000);
    };
    load();
    api<Analytics>('/analytics?days=30').then(setA).catch(() => {});
    return () => clearTimeout(t);
  }, []);

  const first = (me.user.name || '').split(' ')[0];
  const max = me.plan.maxDesigns;

  return (
    <>
      <section className="welcome">
        <div>
          <h1>Welcome back{first ? ',' : ''}<br />{first ? <span className="gold-text">{first}!</span> : null}</h1>
          <p>Let&apos;s bring your jewellery designs to life.</p>
          <div className="row" style={{ marginTop: 22 }}>
            <Link href="/dashboard/upload" className="btn gold"><I.upload width={17} /> Upload design</Link>
            <Link href="/dashboard/analytics" className="btn ghost"><I.chart width={17} /> View analytics</Link>
          </div>
        </div>
        <div className="art relative h-[200px] w-[280px] shrink-0" aria-hidden>
          <div className="absolute inset-6 rounded-full bg-[radial-gradient(closest-side,rgba(212,178,122,0.22),transparent)]" />
          <img src="/gems/round.webp" alt="" width={190} height={190} className="absolute top-2 left-12 h-auto w-[180px] animate-float drop-shadow-[0_30px_40px_rgba(0,0,0,0.6)] motion-reduce:animate-none" />
          <img src="/gems/pear-sm.webp" alt="" width={70} height={70} className="absolute top-0 right-2 h-auto w-[64px] rotate-[24deg] opacity-90" />
          <img src="/gems/emerald-sm.webp" alt="" width={64} height={64} className="absolute bottom-2 left-0 h-auto w-[58px] -rotate-12 opacity-80 blur-[1px]" />
        </div>
      </section>

      <div className="kpis">
        <div className="kpi">
          <span className="ico"><I.gem width={19} /></span>
          <span className="v">{me.usage.designs}{max !== null && <small> / {max}</small>}</span>
          <span className="k">Total designs</span>
        </div>
        <div className="kpi">
          <span className="ico"><I.eye width={19} /></span>
          <span className="v">{a ? compact(a.totals.views) : '—'}</span>
          <span className="k">Views · last 30 days</span>
        </div>
        <div className="kpi">
          <span className="ico"><I.whatsapp width={19} /></span>
          <span className="v">{a ? compact(a.totals.enquiries) : '—'}</span>
          <span className="k">WhatsApp enquiries</span>
        </div>
        <div className="kpi">
          <span className="ico"><I.percent width={19} /></span>
          <span className="v">{a ? pct(a.totals.conversion) : '—'}</span>
          <span className="k">Conversion rate (enquiries ÷ views)</span>
        </div>
      </div>

      <section style={{ marginBottom: 30 }}>
        <div className="panel-head">
          <h3>Recent designs</h3>
          <Link href="/dashboard/designs" className="linkish">View all <I.arrow width={14} /></Link>
        </div>
        {designs === null ? (
          <p className="muted">Loading…</p>
        ) : designs.length === 0 ? (
          <div className="empty">
            <div style={{ filter: 'drop-shadow(0 0 30px rgba(212,178,122,.35))' }}><LogoMark size={72} letter={BRAND} /></div>
            <h2 style={{ marginTop: 22 }}>Your first piece is one upload away</h2>
            <p className="muted" style={{ maxWidth: 440, margin: '0 auto 26px' }}>Upload a GLB, STL, OBJ or Rhino file. About a minute later you&apos;ll have a 360° view to share on WhatsApp.</p>
            <Link href="/dashboard/upload" className="btn gold"><I.upload width={17} /> Upload a CAD file</Link>
          </div>
        ) : (
          <div className="dgrid">
            {designs.slice(0, 4).map((d) => <DesignCard key={d.id} d={d} />)}
            {designs.length < 4 && <AddCard />}
          </div>
        )}
      </section>

      {a && designs && designs.length > 0 && (
        <div className="cols-2">
          <div className="panel">
            <div className="panel-head">
              <h3>Last 30 days</h3>
              <Legend series={SERIES} />
            </div>
            <LineChart dates={a.series.map((s) => s.date)} series={[{ ...SERIES[0]!, values: a.series.map((s) => s.views) }, { ...SERIES[1]!, values: a.series.map((s) => s.enquiries) }]} height={220} />
          </div>
          <div className="panel">
            <div className="panel-head">
              <h3>Top designs</h3>
              <Link href="/dashboard/analytics" className="linkish">Details <I.arrow width={14} /></Link>
            </div>
            <div className="tbl-wrap">
              <table className="tbl">
                <thead><tr><th>Design</th><th className="num">Views</th><th className="num">Enq.</th></tr></thead>
                <tbody>
                  {a.designs.slice(0, 5).map((d) => (
                    <tr key={d.id}>
                      <td><Link href={`/dashboard/designs/${d.id}`}>{d.title}</Link></td>
                      <td className="num">{d.views}</td>
                      <td className="num">{d.enquiries}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
