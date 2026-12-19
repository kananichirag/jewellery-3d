'use client';
import { useEffect, useState } from 'react';
import { useMe } from '@/components/MeContext';
import { api } from '@/lib/api';
import { Pager, fmtDate, usePaged } from '@/lib/admin';
import { confirmDialog } from '@/components/ConfirmDialog';

interface Row { id: string; email: string; name: string; admin: boolean; business: string; signIn: string; lastLogin: string | null; createdAt: string }

export default function Users() {
  const { me } = useMe();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const { data, err, reload } = usePaged<Row>('/admin/users', { q, page });
  const [msg, setMsg] = useState('');
  useEffect(() => setPage(1), [q]);

  async function act(u: Row, body: { admin?: boolean; signOut?: true }, confirmText: string) {
    if (!(await confirmDialog({ title: 'Are you sure?', message: confirmText, confirmLabel: 'Continue' }))) return;
    try {
      await api(`/admin/users/${u.id}`, { method: 'PATCH', json: body });
      setMsg('Done');
      reload();
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  return (
    <>
      <div className="ph"><div><span className="eyebrow">Platform</span><h1>Users</h1></div></div>
      <div className="filters">
        <div className="search"><input type="search" placeholder="Search email or name" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        {msg && <span className="small muted">{msg}</span>}
      </div>
      {err && <p className="error">{err}</p>}
      <div className="panel">
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>User</th><th>Business</th><th>Sign-in</th><th>Last login</th><th>Joined</th><th>Role</th><th /></tr></thead>
            <tbody>
              {data?.rows.map((u) => (
                <tr key={u.id}>
                  <td><div className="cell-main"><span className="avatar sm">{(u.name || u.email)[0]!.toUpperCase()}</span><div><b>{u.name || '—'}</b><small>{u.email}</small></div></div></td>
                  <td>{u.business}</td>
                  <td className="small muted">{u.signIn}</td>
                  <td className="small muted">{fmtDate(u.lastLogin)}</td>
                  <td className="small muted">{fmtDate(u.createdAt)}</td>
                  <td>{u.admin ? <span className="pill gold">Admin</span> : <span className="pill">User</span>}</td>
                  <td className="num">
                    <div className="row" style={{ justifyContent: 'flex-end', flexWrap: 'nowrap', gap: 6 }}>
                      <button className="btn sm ghost" onClick={() => act(u, { signOut: true }, `Sign ${u.email} out of every device?`)}>Sign out all</button>
                      {u.id !== me.user.id && (
                        <button className="btn sm ghost" onClick={() => act(u, { admin: !u.admin }, u.admin ? `Remove admin access from ${u.email}?` : `Give ${u.email} full admin access?`)}>
                          {u.admin ? 'Remove admin' : 'Make admin'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {data?.rows.length === 0 && <tr><td colSpan={7} className="empty-row">No users found.</td></tr>}
            </tbody>
          </table>
        </div>
        <Pager page={page} setPage={setPage} data={data} />
      </div>
    </>
  );
}
