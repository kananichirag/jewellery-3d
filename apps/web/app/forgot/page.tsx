'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AuthShell, Field } from '@/components/AuthShell';
import { I } from '@/components/Icons';
import { api } from '@/lib/api';

export default function Forgot() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [pw, setPw] = useState('');
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    try {
      if (!sent) {
        await api('/auth/otp', { method: 'POST', json: { email, purpose: 'reset' } });
        setSent(true);
      } else {
        await api('/auth/otp/verify', { method: 'POST', json: { email, code, purpose: 'reset', newPassword: pw } });
        router.push('/dashboard');
      }
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  return (
    <AuthShell mode="other" title="Reset your password" subtitle="We'll email you a 6-digit code." footer={<Link href="/login" className="linkish">← Back to log in</Link>}>
      <form className="auth-form" onSubmit={submit}>
        <Field icon={<I.mail width={18} />} label="Email address" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} disabled={sent} />
        {sent && (
          <>
            <p className="notice" style={{ margin: 0 }}>If an account exists for this email, we&apos;ve sent it a 6-digit code.</p>
            <Field icon={<I.lock width={18} />} label="6-digit code" inputMode="numeric" pattern="\d{6}" maxLength={6} required value={code} onChange={(e) => setCode(e.target.value)} />
            <Field icon={<I.lock width={18} />} label="New password" type="password" minLength={8} required autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
          </>
        )}
        {err && <div className="error">{err}</div>}
        <button className="btn gold">{sent ? 'Set new password' : 'Send code'} <I.arrow width={16} /></button>
      </form>
    </AuthShell>
  );
}
