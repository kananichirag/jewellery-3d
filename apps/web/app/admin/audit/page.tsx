'use client';
import { useEffect, useState } from 'react';
import { I } from '@/components/Icons';
import { Select, type SelectOption } from '@/components/Select';
import { Pager, usePaged } from '@/lib/admin';

interface Row { id: string; at: string; actor: string; action: string; target: string; ip: string }

/** Areas match the action prefix (`design.publish` → design); the API filters on it. */
const AREAS: SelectOption[] = [
  { value: '', label: 'All activity' },
  { value: 'design', label: 'Designs', hint: 'Uploads, publishing, deletes' },
  { value: 'upload', label: 'Rejected uploads', hint: 'Failed file checks' },
  { value: 'business', label: 'Business settings' },
  { value: 'account', label: 'Accounts', hint: 'Account deletion' },
  { value: 'admin', label: 'Admin actions', hint: 'Plans, suspensions, Log in as' },
];

export default function Audit() {
  const [q, setQ] = useState('');
  const [area, setArea] = useState('');
  const [page, setPage] = useState(1);
  const { data, err } = usePaged<Row>('/admin/audit', { q, area, page });
  useEffect(() => setPage(1), [q, area]);
  return (
    <>
      <div className="ph"><div><span className="eyebrow">Platform</span><h1>Audit log</h1><p>Uploads, publishing, settings changes and admin actions.</p></div></div>
      <div className="filters">
        <div className="search"><input type="search" placeholder="Search actions, e.g. publish" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select variant="pill" label="Filter by area" icon={<I.list />} value={area} onChange={setArea} options={AREAS} minWidth={240} />
      </div>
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
