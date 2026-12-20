'use client';
import { useState } from 'react';
import { I } from '@/components/Icons';
import { useMe } from '@/components/MeContext';
import { api } from '@/lib/api';

/**
 * Shown while a platform admin is viewing a jeweller's account with "Log in as" (support access): who you are
 * viewing as, and one click back to your own admin account. Fixed to the bottom so it sits over both the dashboard
 * shell and the full-screen studio without changing their layout.
 */
export function ImpersonationBar() {
  const { me } = useMe();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (!me.impersonatedBy) return null;

  async function back() {
    setBusy(true);
    setErr('');
    try {
      await api('/auth/impersonate/stop', { method: 'POST' });
      window.location.assign('/admin'); // full reload: drop everything cached for the jeweller
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div role="status" className="imp-bar">
      <span className="imp-ico"><I.shield width={16} /></span>
      <span className="imp-text">
        Viewing as <b>{me.user.name || me.user.email}</b>
        <small>{me.business.name} · {err || 'support access, recorded in the audit log'}</small>
      </span>
      <button className="btn sm imp-back" onClick={back} disabled={busy}>
        <I.back width={14} /> {busy ? 'Switching…' : 'Back to admin'}
      </button>
    </div>
  );
}
