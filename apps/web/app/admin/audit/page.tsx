'use client';
import { useEffect, useState } from 'react';
import { Pager, usePaged } from '@/lib/admin';

interface Row { id: string; at: string; actor: string; action: string; target: string; ip: string }

export default function Audit() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const { data, err } = usePaged<Row>('/admin/audit', { q, page });
  useEffect(() => setPage(1), [q]);
  return (
    <>
      <div className="ph"><div><span className="eyebrow">Platform</span><h1>Audit log</h1><p>Sign-ins, account changes, publishing and admin actions.</p></div></div>
      <div className="filters"><div className="search"><input type="search" placeholder="Filter by action, e.g. admin" value={q} onChange={(e) => setQ(e.target.value)} /></div></div>
      {err && <p className="error">{err}</p>}
      <div className="panel">
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Time</th><th>Who</th><th>Action</th><th>Target</th><th>IP</th></tr></thead>
            <tbody>
              {data?.rows.map((r) => (
                <tr key={r.id}>
                  <td className="small muted" style={{ whiteSpace: 'nowrap' }}>{new Date(r.at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                  <td>{r.actor}</td>
                  <td><code className="code">{r.action}</code></td>
                  <td className="small muted">{r.target}</td>
                  <td className="small muted">{r.ip}</td>
                </tr>
              ))}
              {data?.rows.length === 0 && <tr><td colSpan={5} className="empty-row">Nothing logged yet.</td></tr>}
            </tbody>
          </table>
        </div>
        <Pager page={page} setPage={setPage} data={data} />
      </div>
    </>
  );
}
