'use client';
import { motion } from 'motion/react';
import { useId } from 'react';

export interface SegOption<T extends string> {
  value: T;
  label: React.ReactNode;
  /** small count after the label, e.g. "Live 3" */
  count?: number;
}

/**
 * Segmented control: a row of options where a pill glides to the chosen one (shared layout animation).
 * Used for list filters and date ranges. role=tablist semantics are left to the caller; this is a radio group.
 */
export function Segmented<T extends string>({ value, onChange, options, label, size, className = '' }: {
  value: T;
  onChange: (v: T) => void;
  options: SegOption<T>[];
  label: string;
  size?: 'sm';
  className?: string;
}) {
  const id = useId();
  return (
    <div role="radiogroup" aria-label={label} className={`seg ${size ?? ''} ${className}`}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button key={o.value} type="button" role="radio" aria-checked={on} className={on ? 'on' : ''} onClick={() => onChange(o.value)}>
            {on && <motion.span layoutId={`seg-${id}`} className="seg-pill" transition={{ type: 'spring', stiffness: 380, damping: 34 }} />}
            {o.label}
            {o.count !== undefined && <span className="n">{o.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
