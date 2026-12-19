'use client';
import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { BRAND } from '@/lib/config';
import { LogoMark } from '@j3d/ui';
import { ApiError, api, type Me } from '@/lib/api';

export const MeContext = createContext<{ me: Me; reload: () => Promise<void> } | null>(null);
export const useMe = () => useContext(MeContext)!;

/** Loads /me once for a logged-in area; sends visitors who aren't logged in to /login. */
export function MeProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [err, setErr] = useState('');
  const reload = useCallback(async () => {
    try {
      setMe(await api<Me>('/me'));
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) router.replace('/login');
      else setErr((e as Error).message);
    }
  }, [router]);
  useEffect(() => {
    reload();
  }, [reload]);

  if (err) return <div className="boot error">Could not reach the server: {err}</div>;
  if (!me)
    return (
      <div className="boot">
        <div style={{ animation: 'pulse 1.4s infinite' }}><LogoMark size={56} letter={BRAND} /></div>
      </div>
    );
  return <MeContext.Provider value={{ me, reload }}>{children}</MeContext.Provider>;
}
