'use client';
import { motion } from 'motion/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { DEFAULT_PLANS } from '@j3d/shared';
import { confirmDialog } from '@/components/ConfirmDialog';
import { I } from '@/components/Icons';
import { PasswordInput } from '@/components/PasswordInput';
import { useMe } from '@/components/MeContext';
import { api } from '@/lib/api';
import { BRAND, SUPPORT_EMAIL } from '@/lib/config';

type Tab = 'profile' | 'business' | 'plan' | 'delete';
const TABS: { id: Tab; label: string; icon: keyof typeof I }[] = [
  { id: 'profile', label: 'Profile', icon: 'user' },
  { id: 'business', label: 'Business', icon: 'store' },
  { id: 'plan', label: 'Plan & billing', icon: 'card' },
  { id: 'delete', label: 'Delete account', icon: 'trash' },
];

const PLAN_COPY: Record<string, { blurb: string; points: string[] }> = {
  free: { blurb: 'For trying it out', points: ['5 designs', 'Metal colour choices for buyers', 'WhatsApp enquiries', `Small ${BRAND} mark on links`] },
  pro: { blurb: 'For growing jewellers', points: ['100 designs', 'Metal and stone choices for buyers', 'Your brand name and colour', `No ${BRAND} mark`, 'Uploads up to 100 MB'] },
  business: { blurb: 'For manufacturers and chains', points: ['Unlimited designs', 'Everything in Pro', 'Team members (coming soon)', 'Priority support'] },
};

export default function Settings() {
  const { me, reload } = useMe();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('profile');
  const [b, setB] = useState({ name: me.business.name, whatsapp: me.business.whatsapp, website: me.business.website, brandColor: me.business.brandColor });
  const [name, setName] = useState(me.user.name);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [del, setDel] = useState({ confirm: '', password: '' });

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('tab') as Tab | null;
    if (t && TABS.some((x) => x.id === t)) setTab(t);
  }, []);
  const go = (t: Tab) => {
    setTab(t);
    setMsg('');
    setErr('');
    window.history.replaceState(null, '', `?tab=${t}`);
  };

  async function run(fn: () => Promise<unknown>) {
    setMsg('');
    setErr('');
    try {
      await fn();
      await reload();
      setMsg('Saved');
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  async function deleteAccount(e: React.FormEvent) {
    e.preventDefault();
    if (!(await confirmDialog({ title: 'Delete your account?', message: 'This permanently deletes your account, all designs and all share links. It cannot be undone.', confirmLabel: 'Delete account', danger: true }))) return;
    try {
      await api('/me', { method: 'DELETE', json: del });
      router.replace('/');
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  const status = (
    <>
      {err && <span className="error">{err}</span>}
      {msg && <span className="notice row" style={{ gap: 6 }}><I.check /> {msg}</span>}
    </>
  );

  return (
    <>
      <div className="ph">
        <div>
          <span className="eyebrow">Account</span>
          <h1>Settings</h1>
        </div>
      </div>
      <div className="settings2">
        <nav>
          {TABS.map((t) => {
            const Icon = I[t.icon];
            return (
              <button key={t.id} className={tab === t.id ? 'on' : ''} aria-current={tab === t.id ? 'page' : undefined} onClick={() => go(t.id)}>
                {tab === t.id && <motion.span layoutId="settings-pill" className="nav-pill" transition={{ type: 'spring', stiffness: 360, damping: 34 }} />}
                <Icon width={17} /> {t.label}
              </button>
            );
          })}
        </nav>

        <div className="settings-body">
          {tab === 'profile' && (
            <form className="panel stack" onSubmit={(e) => { e.preventDefault(); run(() => api('/me', { method: 'PATCH', json: { name } })); }}>
              <h2 className="sec-title">Profile</h2>
              <label>Your name<input value={name} onChange={(e) => setName(e.target.value)} required /></label>
              <label>
                Email
                <input value={me.user.email} disabled />
              </label>
              <div className="signin">
                <span className="small muted">Sign-in methods</span>
                <div className="row" style={{ gap: 8 }}>
                  {me.user.hasPassword && <span className="pill">Password</span>}
                  {me.user.hasGoogle && <span className="pill">Google</span>}
                  <span className="pill">Email code</span>
                </div>
              </div>
              <div className="row"><button className="btn gold">Save changes</button>{status}</div>
            </form>
          )}

          {tab === 'business' && (
            <form className="panel stack" onSubmit={(e) => { e.preventDefault(); run(() => api('/business', { method: 'PATCH', json: b })); }}>
              <h2 className="sec-title">Business</h2>
              <label>Business name<input value={b.name} onChange={(e) => setB({ ...b, name: e.target.value })} required /></label>
              <label>
                WhatsApp number for enquiries
                <input type="tel" value={b.whatsapp} placeholder="91 98765 43210" onChange={(e) => setB({ ...b, whatsapp: e.target.value })} />
                <span className="hint">Include the country code. Buyers never see the number: the button goes through our link.</span>
              </label>
              <label>
                Shop website
                <input value={b.website} placeholder="www.yourshop.in" onChange={(e) => setB({ ...b, website: e.target.value })} />
                <span className="hint">Shown as a “Back to shop” button in your 360° links. Leave empty to hide it.</span>
              </label>
              <label>
                Brand colour {!me.plan.features.branding && <span className="pill gold" style={{ marginLeft: 6 }}>Pro</span>}
                <span className="row">
                  <input type="color" value={b.brandColor} onChange={(e) => setB({ ...b, brandColor: e.target.value })} style={{ width: 54, height: 40, padding: 3 }} />
                  <span className="small muted">{me.plan.features.branding ? 'Used for your name in the viewer' : 'Your name and colour appear in the viewer on Pro and Business'}</span>
                </span>
              </label>
              <div className="row"><button className="btn gold">Save changes</button>{status}</div>
            </form>
          )}

          {tab === 'plan' && (
            <div className="stack" style={{ gap: 18 }}>
              <div className="panel">
                <h2 className="sec-title">Plan &amp; billing</h2>
                <p className="muted" style={{ margin: '4px 0 18px' }}>Choose the right plan for your business. Online payment (UPI and cards) is coming soon. To upgrade now, contact us.</p>
                <div className="current-plan">
                  <div>
                    <span className="small muted">Current plan</span>
                    <div className="cp-name">{me.plan.name}</div>
                  </div>
                  <div style={{ flex: 1, maxWidth: 320 }}>
                    <div className="small muted">{me.usage.designs} of {me.plan.maxDesigns ?? 'unlimited'} designs used</div>
                    {me.plan.maxDesigns !== null && <div className="meter"><div style={{ width: `${Math.min(100, (me.usage.designs / me.plan.maxDesigns) * 100)}%` }} /></div>}
                  </div>
                </div>
              </div>
              <div className="plan-grid">
                {DEFAULT_PLANS.map((p) => {
                  const copy = PLAN_COPY[p.code] ?? { blurb: '', points: [] };
                  const current = p.code === me.plan.code;
                  const best = p.code === 'pro';
                  return (
                    <div key={p.code} className={`plan2 ${best ? 'best' : ''}`}>
                      {best && <span className="tag">Most popular</span>}
                      <div>
                        <h3>{p.name}</h3>
                        <span className="small muted">{copy.blurb}</span>
                      </div>
                      <div className="price">{p.priceInr ? <>₹{p.priceInr.toLocaleString('en-IN')}<small> / month</small></> : p.code === 'free' ? <>₹0<small> / month</small></> : <small className="soon">Price coming soon</small>}</div>
                      <ul>{copy.points.map((x) => <li key={x}><I.check /> {x}</li>)}</ul>
                      {current ? (
                        <button className="btn ghost" disabled>Current plan</button>
                      ) : (
                        <a className={`btn ${best ? 'gold' : 'ghost'}`} href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`Upgrade to ${p.name}`)}&body=${encodeURIComponent(`Business: ${me.business.name}\nAccount: ${me.user.email}`)}`}>
                          {p.code === 'business' ? 'Contact sales' : 'Request upgrade'}
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'delete' && (
            <form className="panel stack danger-zone" onSubmit={deleteAccount}>
              <h2 className="sec-title">Delete account</h2>
              <p className="small muted" style={{ margin: 0 }}>
                {me.business.role === 'owner'
                  ? 'Permanently deletes your account, your business, every design and file, and all share links. Buyers will no longer be able to open your links. This cannot be undone.'
                  : 'Removes you from this business and deletes your account.'}
              </p>
              <label>Type DELETE to confirm<input value={del.confirm} onChange={(e) => setDel({ ...del, confirm: e.target.value })} /></label>
              {me.user.hasPassword && <label>Password<PasswordInput autoComplete="current-password" value={del.password} onChange={(e) => setDel({ ...del, password: e.target.value })} /></label>}
              <div className="row"><button className="btn danger" disabled={del.confirm !== 'DELETE'}><I.trash width={16} /> Delete my account</button>{err && <span className="error">{err}</span>}</div>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
