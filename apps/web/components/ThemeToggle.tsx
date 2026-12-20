'use client';
import { AnimatePresence, motion } from 'motion/react';
import { I } from '@/components/Icons';
import { Segmented } from '@/components/Segmented';
import { useAppTheme, type ThemePref } from '@/components/theme';

/** Top-bar button: flips light ↔ dark; the new theme grows as a circle out of the button. */
export function ThemeToggle({ className = '' }: { className?: string }) {
  const { theme, setPref } = useAppTheme();
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <button
      type="button"
      className={`icon-btn theme-btn ${className}`}
      aria-label={`Switch to ${next} theme`}
      title={`Switch to ${next} theme`}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setPref(next, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
      }}
    >
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={theme}
          className="grid place-items-center"
          initial={{ opacity: 0, rotate: -90, scale: 0.6 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 90, scale: 0.6 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          {theme === 'dark' ? <I.moon width={18} /> : <I.sun width={18} />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

const OPTIONS: { value: ThemePref; label: React.ReactNode }[] = [
  { value: 'light', label: <><I.sun width={14} /> Light</> },
  { value: 'dark', label: <><I.moon width={14} /> Dark</> },
  { value: 'system', label: <><I.monitor width={14} /> Auto</> },
];

/** Appearance picker for the account menu: Light, Dark, or Auto (follow the device). */
export function ThemePicker() {
  const { pref, setPref } = useAppTheme();
  return <Segmented label="Appearance" size="sm" value={pref} onChange={(v) => setPref(v)} options={OPTIONS} />;
}
