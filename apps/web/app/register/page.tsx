'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AuthShell, Field } from '@/components/AuthShell';
import { GoogleButton } from '@/components/GoogleButton';
import { I } from '@/components/Icons';
import { api } from '@/lib/api';

export default function Register() {
  const router = useRouter();
  const [f, setF] = useState({ name: '', businessName: '', email: '', password: '' });
  const [agree, setAgree] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      await api('/auth/register', { method: 'POST', json: f });
      router.push('/dashboard');
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell mode="register" subtitle="Free for your first five designs. No card needed." footer={<>Already have an account? <Link href="/login" className="linkish">Log in</Link></>}>
      <form className="auth-form" onSubmit={submit}>
        <Field icon={<I.user width={18} />} label="Your name" required autoComplete="name" value={f.name} onChange={set('name')} />
        <Field icon={<I.store width={18} />} label="Business name" required autoComplete="organization" value={f.businessName} onChange={set('businessName')} />
        <Field icon={<I.mail width={18} />} label="Email address" type="email" required autoComplete="email" value={f.email} onChange={set('email')} />
        <Field icon={<I.lock width={18} />} label="Password (at least 8 characters)" type="password" required minLength={8} autoComplete="new-password" value={f.password} onChange={set('password')} />
        <label className="check small">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span>I agree to the <Link href="/terms" target="_blank" className="linkish">Terms</Link> and <Link href="/privacy" target="_blank" className="linkish">Privacy policy</Link></span>
        </label>
        {err && <div className="error">{err}</div>}
        <button className="btn gold" disabled={busy || !agree}>Create free account <I.arrow width={16} /></button>
      </form>
      <GoogleButton />
    </AuthShell>
  );
}
