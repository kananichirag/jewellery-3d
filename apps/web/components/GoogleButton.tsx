'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { api, homeAfterLogin } from '@/lib/api';
import { GOOGLE_CLIENT_ID } from '@/lib/config';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize(o: { client_id: string; callback: (r: { credential: string }) => void }): void;
          renderButton(el: HTMLElement, o: Record<string, unknown>): void;
        };
      };
    };
  }
}

/** Google Sign-In (optional): shown only when NEXT_PUBLIC_GOOGLE_CLIENT_ID is set. */
export function GoogleButton() {
  const el = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    const init = () => {
      window.google!.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: async ({ credential }) => {
          try {
            await api('/auth/google', { method: 'POST', json: { credential } });
            router.push(await homeAfterLogin());
          } catch (e) {
            setErr((e as Error).message);
          }
        },
      });
      window.google!.accounts.id.renderButton(el.current!, { theme: 'filled_black', size: 'large', width: 320, text: 'continue_with', shape: 'pill', logo_alignment: 'center' });
    };
    if (window.google) return init();
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = init;
    document.head.appendChild(s);
  }, [router]);

  if (!GOOGLE_CLIENT_ID) return null;
  return (
    <>
      <div className="divider">or continue with</div>
      <div ref={el} style={{ display: 'flex', justifyContent: 'center', minHeight: 44 }} />
      {err && <div className="error">{err}</div>}
    </>
  );
}
