'use client';
import { useEffect, useState } from 'react';
import { confirmDialog } from '@/components/ConfirmDialog';
import { Segmented } from '@/components/Segmented';
import { I } from '@/components/Icons';
import { api, compact } from '@/lib/api';
import { Pager, fmtDate, usePaged } from '@/lib/admin';
import { API } from '@/lib/config';

interface Row { id: string; title: string; status: string; error: string; business: string; format: string; triangles: number; views: number; hasThumbnail: boolean; createdAt: string }
const STATUSES = ['', 'published', 'draft', 'processing', 'failed'];
const LABEL: Record<string, string> = { '': 'All', published: 'Live', draft: 'Draft', processing: 'Processing', failed: 'Failed' };

export default function Designs() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data, err, reload } = usePaged<Row>('/admin/designs', { q, status, page });
  const [msg, setMsg] = useState('');
  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get('status');
    if (s && STATUSES.includes(s)) setStatus(s);
  }, []);
  useEffect(() => setPage(1), [q, status]);

  async function takedown(d: Row) {
    if (!(await confirmDialog({ title: `Take down “${d.title}”?`, message: `From ${d.business}. It is unpublished and every link stops opening. The owner can still see it.`, confirmLabel: 'Take down', danger: true }))) return;
    try {
      await api(`/admin/designs/${d.id}/takedown`, { method: 'POST' });
      setMsg(`“${d.title}” taken down`);
      reload();
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  return (
    <>
      <div className="ph"><div><span className="eyebrow">Platform</span><h1>Designs</h1></div></div>
      <div className="filters">
        <Segmented label="Filter by status" value={status} onChange={setStatus} options={STATUSES.map((s) => ({ value: s, label: LABEL[s] }))} />
        <div className="search"><input type="search" placeholder="Search titles" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        {msg && <span className="small muted">{msg}</span>}
      </div>
      {err && <p className="error">{err}</p>}
      <div className="panel">
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Design</th><th>Business</th><th>Status</th><th className="num">Triangles</th><th className="num">Views</th><th>Created</th><th /></tr></thead>
            <tbody>
              {data?.rows.map((d) => (
                <tr key={d.id}>
                  <td>
                    <div className="cell-main">
                      {d.hasThumbnail
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img className="mini-thumb" src={`${API}/admin/designs/${d.id}/thumbnail`} alt="" />
                        : <span className="mini-thumb none"><I.gem width={16} /></span>}
                      <div><b>{d.title}</b><small>{d.format.toUpperCase()}{d.error ? ` · ${d.error}` : ''}</small></div>
                    </div>
                  </td>
                  <td>{d.business}</td>
                  <td><span className={`dot-status ${d.status}`}>{LABEL[d.status]}</span></td>
                  <td className="num">{compact(d.triangles)}</td>
                  <td className="num">{compact(d.views)}</td>
                  <td className="small muted">{fmtDate(d.createdAt)}</td>
                  <td className="num">{d.status === 'published' && <button className="btn sm danger" onClick={() => takedown(d)}><I.ban width={14} /> Take down</button>}</td>
                </tr>
              ))}
              {data?.rows.length === 0 && <tr><td colSpan={7} className="empty-row">No designs found.</td></tr>}
            </tbody>
          </table>
        </div>
        <Pager page={page} setPage={setPage} data={data} />
      </div>
    </>
  );
}
