'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AuthShell, Field } from '@/components/AuthShell';
import { GoogleButton } from '@/components/GoogleButton';
import { I } from '@/components/Icons';
import { api, homeAfterLogin } from '@/lib/api';

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [mode, setMode] = useState<'password' | 'code' | 'code-sent'>('password');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      if (mode === 'password') await api('/auth/login', { method: 'POST', json: { email, password } });
      else if (mode === 'code') {
        await api('/auth/otp', { method: 'POST', json: { email, purpose: 'login' } });
        setMode('code-sent');
        return;
      } else await api('/auth/otp/verify', { method: 'POST', json: { email, code, purpose: 'login' } });
      router.push(await homeAfterLogin());
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell mode="login" footer={<>Don&apos;t have an account? <Link href="/register" className="linkish">Sign up</Link></>}>
      <form className="auth-form" onSubmit={submit}>
        <Field icon={<I.mail width={18} />} label="Email address" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        {mode === 'password' && (
          <Field icon={<I.lock width={18} />} label="Password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        )}
        {mode === 'code-sent' && (
          <Field icon={<I.lock width={18} />} label="6-digit code from your email" inputMode="numeric" pattern="\d{6}" maxLength={6} required value={code} onChange={(e) => setCode(e.target.value)} />
        )}
        <div className="row small" style={{ justifyContent: 'space-between' }}>
          {mode === 'password' ? (
            <button type="button" className="linkish" onClick={() => setMode('code')}>Email me a login code</button>
          ) : (
            <button type="button" className="linkish" onClick={() => setMode('password')}>Use my password</button>
          )}
          <Link href="/forgot" className="linkish">Forgot password?</Link>
        </div>
        {err && <div className="error">{err}</div>}
        <button className="btn gold" disabled={busy}>{mode === 'code' ? 'Email me a code' : 'Log in'} <I.arrow width={16} /></button>
      </form>
      <GoogleButton />
    </AuthShell>
  );
}
