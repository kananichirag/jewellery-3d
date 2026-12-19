'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

export interface Paged<T> {
  total: number;
  pageSize: number;
  rows: T[];
}

/** Load a paged admin list; reloads when the query changes. */
export function usePaged<T>(path: string, query: Record<string, string | number | undefined>) {
  const [data, setData] = useState<Paged<T> | null>(null);
  const [err, setErr] = useState('');
  const qs = new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)])).toString();
  const reload = useCallback(() => {
    setErr('');
    return api<Paged<T>>(`${path}?${qs}`).then(setData).catch((e) => setErr(e.message));
  }, [path, qs]);
  useEffect(() => {
    const t = setTimeout(reload, 200); // debounce search typing
    return () => clearTimeout(t);
  }, [reload]);
  return { data, err, reload };
}

export function Pager({ page, setPage, data }: { page: number; setPage: (p: number) => void; data: Paged<unknown> | null }) {
  if (!data) return null;
  const pages = Math.max(1, Math.ceil(data.total / data.pageSize));
  return (
    <div className="pager">
      <span>{data.total.toLocaleString('en-IN')} total</span>
      <button className="btn sm ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
      <span>Page {page} of {pages}</span>
      <button className="btn sm ghost" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
    </div>
  );
}

export const fmtDate = (d: string | null) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const fmtBytes = (b: number) => (b > 1e9 ? `${(b / 1e9).toFixed(1)} GB` : b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.round(b / 1e3)} KB`);
export const fmtUptime = (s: number) => (s > 86400 ? `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h` : s > 3600 ? `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m` : `${Math.floor(s / 60)}m`);
