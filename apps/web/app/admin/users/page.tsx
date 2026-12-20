'use client';
import { useEffect, useState } from 'react';
import { useMe } from '@/components/MeContext';
import { api } from '@/lib/api';
import { Pager, fmtDate, usePaged } from '@/lib/admin';
import { confirmDialog } from '@/components/ConfirmDialog';
import { I } from '@/components/Icons';
import { Select, type SelectOption } from '@/components/Select';

interface Row { id: string; email: string; name: string; admin: boolean; business: string; signIn: string; lastLogin: string | null; createdAt: string }

const ROLES: SelectOption[] = [
  { value: '', label: 'All roles' },
  { value: 'user', label: 'Jewellers', hint: 'Business owners and members' },
  { value: 'admin', label: 'Platform admins' },
];
const SIGNIN: SelectOption[] = [
  { value: '', label: 'Any sign-in' },
  { value: 'password', label: 'Password' },
  { value: 'google', label: 'Google' },
  { value: 'code', label: 'Email code only' },
];

export default function Users() {
  const { me } = useMe();
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [signin, setSignin] = useState('');
  const [page, setPage] = useState(1);
  const { data, err, reload } = usePaged<Row>('/admin/users', { q, role, signin, page });
  useEffect(() => setPage(1), [q, role, signin]);
  const [msg, setMsg] = useState('');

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

  /** Support access: open this user's dashboard as them (no password needed; audited; 2-hour session). */
  async function logInAs(u: Row) {
    const ok = await confirmDialog({
      title: `Log in as ${u.name || u.email}?`,
      message: `You'll see ${u.business}'s dashboard exactly as they do, for up to 2 hours. This is recorded in the audit log. Use "Back to admin" in the banner to return.`,
      confirmLabel: 'Log in as user',
    });
    if (!ok) return;
    try {
      await api(`/admin/users/${u.id}/impersonate`, { method: 'POST' });
      window.location.assign('/dashboard'); // full reload: every cached "me" belongs to the admin
    } catch (e) {
      setMsg((e as Error).message);
    }
  }

  return (
    <>
      <div className="ph"><div><span className="eyebrow">Platform</span><h1>Users</h1><p>Passwords are stored as one-way hashes and can't be shown. Use <b>Log in as</b> to open a jeweller's dashboard.</p></div></div>
      <div className="filters">
        <div className="search"><input type="search" placeholder="Search email or name" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select variant="pill" label="Filter by role" icon={<I.users />} value={role} onChange={setRole} options={ROLES} />
        <Select variant="pill" label="Filter by sign-in method" icon={<I.lock />} value={signin} onChange={setSignin} options={SIGNIN} minWidth={210} />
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
                      {!u.admin && u.id !== me.user.id && u.business !== '—' && (
                        <button className="btn sm gold" onClick={() => logInAs(u)}>Log in as <I.arrow width={14} /></button>
                      )}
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
