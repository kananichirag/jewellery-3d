'use client';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { I } from '@/components/Icons';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  /** muted second line in the list, e.g. "₹999 / month" */
  hint?: string;
  /** leading icon in the list and the trigger */
  icon?: React.ReactNode;
  /** small colour dot (any CSS colour, e.g. var(--ok)) for status-like options */
  dot?: string;
}

const EASE = [0.22, 1, 0.36, 1] as const;
const ROW = 40; // estimated option height for flip-up placement
const GAP = 6;

/**
 * Themed dropdown that replaces the native <select> everywhere in the app.
 *
 * - `variant="pill"` for filter bars (turns gold once a filter other than the first option is set);
 *   `variant="field"` (default) matches text inputs in forms.
 * - The list is portalled to <body> with fixed positioning, so tables, drawers and overflow:hidden never clip it;
 *   it opens downward, or upward when there is no room, and follows scrolling and resizing.
 * - It copies the trigger's scheme (.theme-light / .theme-dark) so it matches marketing sections too.
 * - Keyboard: ↑/↓/Home/End move, Enter/Space choose, Esc/Tab close, typing a letter jumps to the next match.
 *   ARIA: a combobox button controlling a listbox (focus stays on the button; aria-activedescendant).
 */
export function Select<T extends string>({
  value,
  onChange,
  options,
  label,
  variant = 'field',
  icon,
  placeholder = 'Choose…',
  disabled,
  className = '',
  id,
  minWidth = 200,
}: {
  value: T;
  onChange: (v: T) => void;
  options: SelectOption<T>[];
  /** accessible name (shown to screen readers; the visible text is the chosen option) */
  label: string;
  variant?: 'field' | 'pill';
  /** leading icon in the trigger (overrides the option's own icon) */
  icon?: React.ReactNode;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
  /** minimum list width in px (the list is never narrower than the trigger) */
  minWidth?: number;
}) {
  const uid = useId();
  const listId = `${uid}-list`;
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<{ left: number; top: number; width: number; up: boolean; maxH: number } | null>(null);
  const [scheme, setScheme] = useState('');
  const typed = useRef({ s: '', t: 0 });

  const index = options.findIndex((o) => o.value === value);
  const current = options[index];
  const isSet = variant === 'pill' && index > 0;

  const place = useCallback(() => {
    const el = btn.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const want = Math.min(options.length * ROW + 12, 320);
    const below = window.innerHeight - r.bottom - GAP - 8;
    const above = r.top - GAP - 8;
    const up = below < want && above > below;
    const width = Math.min(Math.max(r.width, minWidth), window.innerWidth - 16);
    const left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8));
    setPos({ left, width, up, top: up ? r.top - GAP : r.bottom + GAP, maxH: Math.max(140, Math.min(320, up ? above : below)) });
  }, [options.length, minWidth]);

  const show = () => {
    if (disabled) return;
    const s = btn.current?.closest('.theme-light, .theme-dark');
    setScheme(s ? (s.classList.contains('theme-light') ? 'theme-light' : 'theme-dark') : '');
    setActive(Math.max(0, index));
    place();
    setOpen(true);
  };
  const close = (focus = true) => {
    setOpen(false);
    if (focus) btn.current?.focus();
  };
  const choose = (i: number) => {
    const o = options[i];
    if (!o) return;
    if (o.value !== value) onChange(o.value);
    close();
  };

  // follow the trigger while open; close when clicking elsewhere
  useLayoutEffect(() => {
    if (!open) return;
    const onMove = () => place();
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!btn.current?.contains(t) && !list.current?.contains(t)) close(false);
    };
    window.addEventListener('resize', onMove);
    window.addEventListener('scroll', onMove, true);
    window.addEventListener('mousedown', onDown);
    return () => {
      window.removeEventListener('resize', onMove);
      window.removeEventListener('scroll', onMove, true);
      window.removeEventListener('mousedown', onDown);
    };
  }, [open, place]);

  // keep the highlighted option in view
  useEffect(() => {
    if (open) list.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  function onKeyDown(e: React.KeyboardEvent) {
    const last = options.length - 1;
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        show();
      }
      return;
    }
    const move = (i: number) => {
      e.preventDefault();
      setActive(Math.max(0, Math.min(last, i)));
    };
    if (e.key === 'ArrowDown') move(active + 1);
    else if (e.key === 'ArrowUp') move(active - 1);
    else if (e.key === 'Home') move(0);
    else if (e.key === 'End') move(last);
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      choose(active);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') close(false);
    else if (e.key.length === 1 && /\S/.test(e.key)) {
      // type-ahead: letters typed within 0.7s build a prefix
      const now = Date.now();
      typed.current = { s: (now - typed.current.t < 700 ? typed.current.s : '') + e.key.toLowerCase(), t: now };
      const s = typed.current.s;
      const from = s.length === 1 ? active + 1 : active;
      const order = [...options.keys()].map((k) => (k + from) % options.length);
      const hit = order.find((k) => options[k]!.label.toLowerCase().startsWith(s));
      if (hit !== undefined) setActive(hit);
    }
  }

  const lead = icon ?? current?.icon ?? (current?.dot ? <i className="sel-dot" style={{ background: current.dot }} /> : null);

  return (
    <>
      <button
        ref={btn}
        id={id}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${uid}-o${active}` : undefined}
        disabled={disabled}
        className={`sel-btn sel-${variant} ${isSet ? 'is-set' : ''} ${open ? 'is-open' : ''} ${className}`}
        onClick={() => (open ? close() : show())}
        onKeyDown={onKeyDown}
      >
        {lead && <span className="sel-lead">{lead}</span>}
        <span className={`sel-value ${current ? '' : 'muted'}`}>{current?.label ?? placeholder}</span>
        <motion.span className="sel-chev" animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.3, ease: EASE }}>
          <I.chevron width={16} />
        </motion.span>
      </button>
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && pos && (
              <motion.div
                ref={list}
                id={listId}
                role="listbox"
                aria-label={label}
                className={`sel-pop ${scheme}`}
                style={{
                  left: pos.left,
                  width: pos.width,
                  maxHeight: pos.maxH,
                  ...(pos.up ? { bottom: window.innerHeight - pos.top } : { top: pos.top }),
                  transformOrigin: pos.up ? 'bottom center' : 'top center',
                }}
                initial={{ opacity: 0, scale: 0.96, y: pos.up ? 6 : -6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98, y: pos.up ? 4 : -4, transition: { duration: 0.15 } }}
                transition={{ duration: 0.28, ease: EASE }}
                onMouseDown={(e) => e.preventDefault() /* keep focus on the trigger */}
              >
                {options.map((o, i) => {
                  const on = o.value === value;
                  return (
                    <div
                      key={o.value || '_'}
                      id={`${uid}-o${i}`}
                      data-i={i}
                      role="option"
                      aria-selected={on}
                      className={`sel-opt ${on ? 'on' : ''}`}
                      onMouseEnter={() => setActive(i)}
                      onClick={() => choose(i)}
                    >
                      {i === active && <motion.span layoutId={`${uid}-hl`} className="sel-hl" transition={{ type: 'spring', stiffness: 520, damping: 40 }} />}
                      {o.icon ? <span className="sel-lead">{o.icon}</span> : o.dot ? <i className="sel-dot" style={{ background: o.dot }} /> : null}
                      <span className="sel-text">
                        {o.label}
                        {o.hint && <small>{o.hint}</small>}
                      </span>
                      {on && <I.check width={15} className="sel-tick" />}
                    </div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
