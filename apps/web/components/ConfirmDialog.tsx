'use client';
import { useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { I } from '@/components/Icons';

interface Options {
  title: string;
  message?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Red confirm button and warning icon, for actions that delete or block. */
  danger?: boolean;
}

function Dialog({ title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger, done }: Options & { done: (ok: boolean) => void }) {
  const cancelBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // Focus Cancel, not the destructive action, so a stray Enter is safe.
    cancelBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && done(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [done]);

  return (
    <div className="cdlg-backdrop" onMouseDown={(e) => e.target === e.currentTarget && done(false)}>
      <div className="cdlg" role="alertdialog" aria-modal="true" aria-labelledby="cdlg-title" aria-describedby="cdlg-msg">
        <span className={`cdlg-ico ${danger ? 'danger' : ''}`}>{danger ? <I.trash width={22} /> : <I.shield width={22} />}</span>
        <h3 id="cdlg-title">{title}</h3>
        {message && <p id="cdlg-msg" className="muted">{message}</p>}
        <div className="cdlg-actions">
          <button ref={cancelBtn} className="btn ghost" onClick={() => done(false)}>{cancelLabel}</button>
          <button className={`btn ${danger ? 'danger' : 'gold'}`} onClick={() => done(true)}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

/** In-app replacement for window.confirm(). Resolves true when the user confirms. */
export function confirmDialog(opts: Options): Promise<boolean> {
  return new Promise((resolve) => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    const prevFocus = document.activeElement as HTMLElement | null;
    const done = (ok: boolean) => {
      host.querySelector('.cdlg-backdrop')?.classList.add('out');
      setTimeout(() => {
        root.unmount();
        host.remove();
        prevFocus?.focus?.();
      }, 160);
      resolve(ok);
    };
    root.render(<Dialog {...opts} done={done} />);
  });
}
