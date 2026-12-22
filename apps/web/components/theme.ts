'use client';
import { useEffect, useSyncExternalStore } from 'react';

/**
 * App colour theme (dashboard, studio, admin): 'light' | 'dark' | 'system' (default).
 *
 * The resolved theme lives on <html data-app-theme="light|dark">. THEME_SCRIPT (inlined in app/layout.tsx) sets it
 * before the first paint, so there is no flash and React never renders theme-dependent markup on the server.
 * styles/scheme.css maps `[data-app-theme='light']` to the ivory tokens; dark is the :root default.
 * Marketing pages wrap themselves in .theme-light / .theme-dark, so this attribute never changes them.
 */
export type ThemePref = 'light' | 'dark' | 'system';
export type Theme = 'light' | 'dark';

// Storage key kept from the first brand name, so existing users keep their choice.
export const THEME_KEY = 'facetra-theme';

/** Runs before paint (inlined in <head>): keep it tiny, dependency-free and in sync with resolve() below. */
export const THEME_SCRIPT = `try{var p=localStorage.getItem('${THEME_KEY}')||'system';var t=p==='light'||p==='dark'?p:(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark');document.documentElement.dataset.appTheme=t;}catch(e){document.documentElement.dataset.appTheme='dark';}`;

const systemTheme = (): Theme => (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');

function readPref(): ThemePref {
  try {
    const p = localStorage.getItem(THEME_KEY);
    return p === 'light' || p === 'dark' ? p : 'system';
  } catch {
    return 'system';
  }
}

const resolve = (p: ThemePref): Theme => (p === 'system' ? systemTheme() : p);

// ── tiny external store: preference + resolved theme ─────────────────────────────────────
const listeners = new Set<() => void>();
let snapshot = { pref: 'system' as ThemePref, theme: 'dark' as Theme };
const SERVER = snapshot;

function refresh() {
  const pref = readPref();
  const theme = (document.documentElement.dataset.appTheme as Theme) || resolve(pref);
  if (pref !== snapshot.pref || theme !== snapshot.theme) {
    snapshot = { pref, theme };
    listeners.forEach((l) => l());
  }
}

function subscribe(l: () => void) {
  listeners.add(l);
  refresh();
  return () => listeners.delete(l);
}

/** Apply a theme to <html>, with a circular reveal from (x, y) where the View Transitions API is available. */
function apply(theme: Theme, origin?: { x: number; y: number }) {
  const root = document.documentElement;
  if (root.dataset.appTheme === theme) return refresh();
  const set = () => {
    root.dataset.appTheme = theme;
    refresh();
  };
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
  if (!origin || reduce || !doc.startViewTransition) return set();
  const r = Math.hypot(Math.max(origin.x, innerWidth - origin.x), Math.max(origin.y, innerHeight - origin.y));
  const vt = doc.startViewTransition(set);
  vt.ready
    .then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${origin.x}px ${origin.y}px)`, `circle(${r}px at ${origin.x}px ${origin.y}px)`] },
        { duration: 650, easing: 'cubic-bezier(.22,1,.36,1)', pseudoElement: '::view-transition-new(root)' },
      );
    })
    .catch(() => {});
}

export function setThemePref(pref: ThemePref, origin?: { x: number; y: number }) {
  try {
    if (pref === 'system') localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, pref);
  } catch {
    /* private mode: the choice lasts for this page only */
  }
  apply(resolve(pref), origin);
}

/** Current preference + resolved theme; follows the OS while the preference is 'system'. */
export function useAppTheme() {
  const s = useSyncExternalStore(subscribe, () => snapshot, () => SERVER);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const onChange = () => readPref() === 'system' && apply(systemTheme());
    mq.addEventListener('change', onChange);
    // another tab changed the preference
    const onStorage = (e: StorageEvent) => e.key === THEME_KEY && apply(resolve(readPref()));
    window.addEventListener('storage', onStorage);
    return () => {
      mq.removeEventListener('change', onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  return { ...s, setPref: setThemePref };
}
