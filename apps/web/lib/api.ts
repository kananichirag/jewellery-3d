'use client';
import { API } from './config';

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** JSON API call with the session cookie. Throws ApiError with the server's message. */
export async function api<T = unknown>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  const res = await fetch(`${API}${path}`, {
    credentials: 'include',
    ...rest,
    headers: { ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  }).catch(() => {
    // fetch only rejects when the API can't be reached at all (offline, server down, wrong API address, CORS)
    throw new ApiError(0, "Can't reach the server right now. Check your connection and try again.");
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body.error ?? `Request failed (${res.status})`);
  }
  const ct = res.headers.get('content-type') ?? '';
  return (ct.includes('json') ? res.json() : res.arrayBuffer()) as Promise<T>;
}

/**
 * Where to go right after signing in: platform admins land on the admin console, everyone else on their studio.
 * The login endpoints only set the session cookie, so ask /me who just signed in. Falls back to the studio.
 */
export async function homeAfterLogin(): Promise<string> {
  try {
    const me = await api<{ user: { isAdmin: boolean } }>('/me');
    return me.user.isAdmin ? '/admin' : '/dashboard';
  } catch {
    return '/dashboard';
  }
}

export interface Me {
  user: { id: string; email: string; name: string; hasPassword: boolean; hasGoogle: boolean; isAdmin: boolean };
  business: { id: string; name: string; whatsapp: string; website: string; suspended: boolean; brandColor: string; role: string };
  plan: { code: string; name: string; maxDesigns: number | null; maxUploadMb: number; features: { colourOptions: string; watermark: boolean; branding: boolean } };
  usage: { designs: number };
  /** Set while a platform admin is viewing this account with "Log in as". */
  impersonatedBy?: { email: string; name: string } | null;
}

export interface DesignListItem {
  id: string;
  title: string;
  category: string;
  status: 'processing' | 'draft' | 'published' | 'failed';
  error?: string;
  hasThumbnail: boolean;
  createdAt: string;
  price: number | null;
  link: string | null;
  views: number;
}

/** ₹1,49,000 (Indian digit grouping) */
export const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;
/** 1.2K / 3.4M */
export const compact = (n: number) => (n >= 1000 ? new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(n) : String(n));
/** "2 days ago" */
export function ago(iso: string | Date) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  const r = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  if (s < 60) return 'just now';
  if (s < 3600) return r.format(-Math.round(s / 60), 'minute');
  if (s < 86400) return r.format(-Math.round(s / 3600), 'hour');
  if (s < 30 * 86400) return r.format(-Math.round(s / 86400), 'day');
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
