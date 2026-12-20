'use client';
import Link from 'next/link';
import { motion } from 'motion/react';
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
  { label: 'Views', color: 'var(--chart-1)' },
  { label: 'WhatsApp enquiries', color: 'var(--chart-2)' },
];

const EASE = [0.22, 1, 0.36, 1] as const;
const greeting = (h: number) => (h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening');

/** Getting-started checklist: the four steps from upload to a buyer's first view. Hidden once all are done. */
function Setup({ designs, views, whatsapp }: { designs: DesignListItem[]; views: number | null; whatsapp: boolean }) {
  const steps = [
    { done: designs.length > 0, title: 'Upload a CAD file', hint: 'GLB, STL, OBJ or Rhino', href: '/dashboard/upload' },
    { done: designs.some((d) => d.status === 'published'), title: 'Publish a design', hint: 'Get a link and QR code', href: '/dashboard/designs' },
    { done: whatsapp, title: 'Add your WhatsApp number', hint: 'Buyers enquire in one tap', href: '/dashboard/settings' },
    { done: (views ?? 0) > 0, title: 'Get your first view', hint: 'Share the link with a buyer', href: '/dashboard/designs' },
  ];
  const count = steps.filter((s) => s.done).length;
  if (count === steps.length) return null;
  return (
    <motion.section className="setup" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE, delay: 0.1 }} aria-label="Getting started">
      <div>
        <h3>Getting started</h3>
        <p>{count} of {steps.length} done. Finish these to start getting enquiries.</p>
        <div className="meter"><motion.div initial={{ width: 0 }} animate={{ width: `${(count / steps.length) * 100}%` }} transition={{ duration: 0.9, ease: EASE, delay: 0.3 }} /></div>
      </div>
      <ol>
        {steps.map((s, i) => (
          <motion.li key={s.title} className={s.done ? 'done' : ''} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE, delay: 0.18 + i * 0.07 }}>
            <Link href={s.href}>
              <span className="tick" aria-hidden>{s.done ? <I.check width={12} /> : i + 1}</span>
              <b>{s.title}</b>
              <small>{s.done ? 'Done' : s.hint}</small>
            </Link>
          </motion.li>
        ))}
      </ol>
    </motion.section>
  );
}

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
  // The studio renders only after /me loads in the browser, so local time is safe here (no server render to mismatch)
  const now = new Date();
  const hour = now.getHours();
  const today = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <>
      <section className="welcome">
        <div>
          <span className="date">{today}</span>
          <h1>{greeting(hour)}{first ? <>, <em>{first}</em></> : null}</h1>
          <p>Here&apos;s how your pieces are doing.</p>
        </div>
      </section>

      {designs !== null && <Setup designs={designs} views={a ? a.totals.views : null} whatsapp={!!me.business.whatsapp} />}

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
          <span className="k">Conversion rate</span>
          <span className="d">Enquiries ÷ views</span>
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
            <div style={{ filter: 'drop-shadow(0 0 30px var(--accent-a25))' }}><LogoMark size={72} letter={BRAND} /></div>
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
