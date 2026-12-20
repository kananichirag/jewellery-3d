'use client';
import { AnimatePresence, motion } from 'motion/react';
import { useRef, useState } from 'react';
import { I } from '@/components/Icons';

/**
 * Password field with a show/hide eye button. Used by every password input (login, sign up, reset, delete account),
 * directly or through AuthShell's <Field type="password">.
 * The button never submits the form, keeps focus and the caret in the field, and says what it does to screen readers.
 */
export function PasswordInput({ className = '', ...input }: Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> & { type?: string }) {
  const [shown, setShown] = useState(false);
  const ref = useRef<HTMLInputElement>(null);

  function toggle() {
    const el = ref.current;
    const start = el?.selectionStart ?? null;
    const end = el?.selectionEnd ?? null;
    setShown((s) => !s);
    // switching type resets the caret in some browsers: restore it after React re-renders
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus({ preventScroll: true });
      if (start !== null && end !== null) el.setSelectionRange(start, end);
    });
  }

  return (
    <span className={`pw ${className}`}>
      <input {...input} ref={ref} type={shown ? 'text' : 'password'} autoCapitalize="off" autoCorrect="off" spellCheck={false} />
      <button
        type="button"
        className="pw-eye"
        onClick={toggle}
        onMouseDown={(e) => e.preventDefault() /* don't steal focus from the field */}
        aria-label={shown ? 'Hide password' : 'Show password'}
        aria-pressed={shown}
        title={shown ? 'Hide password' : 'Show password'}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={shown ? 'off' : 'on'}
            className="grid place-items-center"
            initial={{ opacity: 0, scale: 0.6, rotate: -20 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, scale: 0.6, rotate: 20 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            {shown ? <I.eyeOff width={18} /> : <I.eye width={18} />}
          </motion.span>
        </AnimatePresence>
      </button>
    </span>
  );
}
