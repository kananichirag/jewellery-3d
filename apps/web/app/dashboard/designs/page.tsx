'use client';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { BRAND } from '@/lib/config';
import { LogoMark } from '@j3d/ui';
import { AddCard, DesignCard } from '@/components/DesignCard';
import { Segmented } from '@/components/Segmented';
import { Select, type SelectOption } from '@/components/Select';
import { I } from '@/components/Icons';
import { api, type DesignListItem } from '@/lib/api';

type Filter = 'all' | 'published' | 'draft';
type Sort = 'new' | 'old' | 'views' | 'name';
const SORTS: SelectOption<Sort>[] = [
  { value: 'new', label: 'Newest first' },
  { value: 'old', label: 'Oldest first' },
  { value: 'views', label: 'Most viewed' },
  { value: 'name', label: 'Name A–Z' },
];
const SORTERS: Record<Sort, (a: DesignListItem, b: DesignListItem) => number> = {
  new: (a, b) => b.createdAt.localeCompare(a.createdAt),
  old: (a, b) => a.createdAt.localeCompare(b.createdAt),
  views: (a, b) => b.views - a.views,
  name: (a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base' }),
};

export default function MyDesigns() {
  const [designs, setDesigns] = useState<DesignListItem[] | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<Sort>('new');

  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const load = async () => {
      const list = await api<DesignListItem[]>('/designs');
      setDesigns(list);
      if (list.some((d) => d.status === 'processing')) t = setTimeout(load, 3000);
    };
    load();
    return () => clearTimeout(t);
  }, []);

  const shown = useMemo(
    () =>
      (designs ?? [])
        .filter((d) => (filter === 'all' || (filter === 'published' ? d.status === 'published' : d.status !== 'published')) && d.title.toLowerCase().includes(q.toLowerCase()))
        .sort(SORTERS[sort]),
    [designs, filter, q, sort],
  );
  const count = (f: Filter) => (designs ?? []).filter((d) => f === 'all' || (f === 'published' ? d.status === 'published' : d.status !== 'published')).length;

  return (
    <>
      <div className="ph">
        <div>
          <span className="eyebrow">Collection</span>
          <h1>My designs</h1>
        </div>
        <span className="spacer" />
        <Link href="/dashboard/upload" className="btn gold"><I.upload width={17} /> Upload design</Link>
      </div>

      {designs === null ? (
        <p className="muted">Loading your collection…</p>
      ) : designs.length === 0 ? (
        <div className="empty">
          <div style={{ filter: 'drop-shadow(0 0 30px var(--accent-a25))' }}><LogoMark size={72} letter={BRAND} /></div>
          <h2 style={{ marginTop: 22 }}>No designs yet</h2>
          <p className="muted" style={{ maxWidth: 440, margin: '0 auto 26px' }}>Upload a GLB, STL, OBJ or Rhino file to create your first 360° view.</p>
          <Link href="/dashboard/upload" className="btn gold"><I.upload width={17} /> Upload a CAD file</Link>
        </div>
      ) : (
        <>
          <div className="toolbar">
            <Segmented
              label="Filter designs"
              value={filter}
              onChange={setFilter}
              options={(['all', 'published', 'draft'] as const).map((f) => ({ value: f, label: f === 'all' ? 'All' : f === 'published' ? 'Live' : 'Drafts', count: count(f) }))}
            />
            <span className="spacer" />
            <Select variant="pill" label="Sort designs" icon={<I.list />} value={sort} onChange={setSort} options={SORTS} minWidth={190} />
            <div className="search"><input type="search" placeholder="Search designs" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          </div>
          <div className="dgrid">
            {shown.map((d) => <DesignCard key={d.id} d={d} />)}
            {filter !== 'published' && !q && <AddCard />}
          </div>
          {shown.length === 0 && <p className="muted" style={{ textAlign: 'center', padding: 40 }}>No designs match “{q}”.</p>}
        </>
      )}
    </>
  );
}
