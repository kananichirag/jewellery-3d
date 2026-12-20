'use client';
import { useEffect, useState } from 'react';
import { DEFAULT_PLANS } from '@j3d/shared';
import { confirmDialog } from '@/components/ConfirmDialog';
import { I } from '@/components/Icons';
import { Select, type SelectOption } from '@/components/Select';
import { api, compact } from '@/lib/api';
import { Pager, fmtDate, usePaged } from '@/lib/admin';
import { API } from '@/lib/config';

interface Row { id: string; name: string; ownerEmail: string; ownerName: string; plan: string; suspended: boolean; designs: number; live: number; views30: number; members: number; createdAt: string }
interface Detail {
  id: string; name: string; plan: string; suspended: boolean; website: string; hasWhatsapp: boolean; createdAt: string;
  members: { id: string; email: string; name: string; role: string }[];
  designs: { id: string; title: string; status: string; createdAt: string; hasThumbnail: boolean }[];
}

const planHint = (p: (typeof DEFAULT_PLANS)[number]) => `${p.maxDesigns === null ? 'Unlimited' : `Up to ${p.maxDesigns}`} designs · ${p.maxUploadMb} MB uploads`;
const PLAN_FILTER: SelectOption[] = [{ value: '', label: 'All plans' }, ...DEFAULT_PLANS.map((p) => ({ value: p.code, label: p.name }))];
const PLAN_PICK: SelectOption[] = DEFAULT_PLANS.map((p) => ({ value: p.code, label: p.name, hint: planHint(p) }));
const STATUS_FILTER: SelectOption[] = [
  { value: '', label: 'Any status' },
  { value: 'active', label: 'Active', dot: 'var(--ok)' },
  { value: 'suspended', label: 'Suspended', dot: 'var(--err)' },
];

export default function Businesses() {
  const [q, setQ] = useState('');
  const [plan, setPlan] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data, err, reload } = usePaged<Row>('/admin/businesses', { q, plan, status, page });
  const [sel, setSel] = useState<string | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [msg, setMsg] = useState('');

  useEffect(() => setPage(1), [q, plan, status]);
  useEffect(() => {
    setDetail(null);
    setMsg('');
    if (sel) api<Detail>(`/admin/businesses/${sel}`).then(setDetail).catch((e) => setMsg(e.message));
  }, [sel]);

  async function patch(body: { plan?: string; suspended?: boolean }) {
    if (!detail) return;
    if (body.suspended === true && !(await confirmDialog({ title: `Suspend “${detail.name}”?`, message: "Their links stop opening and they can't make changes until you lift it.", confirmLabel: 'Suspend', danger: true }))) return;
    try {
      await api(`/admin/businesses/${detail.id}`, { method: 'PATCH', json: body });
      setDetail({ ...detail, ...body });
      setMsg('Saved');
      reload();
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  return (
    <>
      <div className="ph"><div><span className="eyebrow">Platform</span><h1>Businesses</h1></div></div>
      <div className="filters">
        <div className="search"><input type="search" placeholder="Search by business name" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select variant="pill" label="Filter by plan" icon={<I.card />} value={plan} onChange={setPlan} options={PLAN_FILTER} minWidth={220} />
        <Select variant="pill" label="Filter by status" value={status} onChange={setStatus} options={STATUS_FILTER} />
      </div>
      {err && <p className="error">{err}</p>}

      <div className={`with-drawer ${sel ? 'open' : ''}`}>
        <div className="panel">
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Business</th><th>Plan</th><th className="num">Designs</th><th className="num">Views 30d</th><th>Joined</th><th>Status</th></tr></thead>
              <tbody>
                {data?.rows.map((b) => (
                  <tr key={b.id} className={sel === b.id ? 'sel' : ''} onClick={() => setSel(b.id)} style={{ cursor: 'pointer' }}>
                    <td><div className="cell-main"><span className="avatar sm">{b.name[0]?.toUpperCase()}</span><div><b>{b.name}</b><small>{b.ownerEmail}</small></div></div></td>
                    <td><span className={`pill ${b.plan !== 'free' ? 'gold' : ''}`}>{b.plan}</span></td>
                    <td className="num">{b.designs} <span className="muted small">({b.live} live)</span></td>
                    <td className="num">{compact(b.views30)}</td>
                    <td className="small muted">{fmtDate(b.createdAt)}</td>
                    <td>{b.suspended ? <span className="pill bad">Suspended</span> : <span className="pill ok">Active</span>}</td>
                  </tr>
                ))}
                {data?.rows.length === 0 && <tr><td colSpan={6} className="empty-row">No businesses found.</td></tr>}
              </tbody>
            </table>
          </div>
          <Pager page={page} setPage={setPage} data={data} />
        </div>

        {sel && (
          <aside className="drawer panel">
            <div className="panel-head">
              <h3>{detail?.name ?? 'Loading…'}</h3>
              <button className="icon-btn" style={{ marginLeft: 'auto' }} onClick={() => setSel(null)} aria-label="Close"><I.x /></button>
            </div>
            {detail && (
              <div className="stack" style={{ gap: 18 }}>
                <div className="kv">
                  <span>Joined</span><b>{fmtDate(detail.createdAt)}</b>
                  <span>WhatsApp set</span><b>{detail.hasWhatsapp ? 'Yes' : 'No'}</b>
                  <span>Website</span><b>{detail.website ? <a className="linkish" href={detail.website} target="_blank" rel="noreferrer">{detail.website.replace(/^https?:\/\//, '')}</a> : '—'}</b>
                </div>
                <div className="form-row">
                  <span className="form-label">Plan</span>
                  <Select label="Plan" value={detail.plan} onChange={(v) => patch({ plan: v })} options={PLAN_PICK} icon={<I.card />} />
                </div>
                <div>
                  <h4 className="mini-h">Members</h4>
                  {detail.members.map((m) => (
                    <div key={m.id} className="row small" style={{ padding: '6px 0' }}><span>{m.name || m.email}</span><span className="muted">{m.email}</span><span className="spacer" /><span className="pill">{m.role}</span></div>
                  ))}
                </div>
                <div>
                  <h4 className="mini-h">Designs ({detail.designs.length})</h4>
                  <div className="thumb-row">
                    {detail.designs.slice(0, 12).map((d) => (
                      d.hasThumbnail
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img key={d.id} src={`${API}/admin/designs/${d.id}/thumbnail`} alt={d.title} title={`${d.title} · ${d.status}`} />
                        : <span key={d.id} className="no-thumb" title={d.title}><I.gem width={16} /></span>
                    ))}
                  </div>
                </div>
                <div className="row">
                  {detail.suspended ? (
                    <button className="btn gold sm" onClick={() => patch({ suspended: false })}>Lift suspension</button>
                  ) : (
                    <button className="btn danger sm" onClick={() => patch({ suspended: true })}><I.ban width={15} /> Suspend</button>
                  )}
                  {msg && <span className="small muted">{msg}</span>}
                </div>
              </div>
            )}
          </aside>
        )}
      </div>
    </>
  );
}
