'use client';
import Link from 'next/link';
import { LogoMark } from '@j3d/ui';
import { I } from '@/components/Icons';
import { ago, inr, type DesignListItem } from '@/lib/api';
import { API, BRAND } from '@/lib/config';

const STATUS: Record<DesignListItem['status'], string> = { published: 'Live', draft: 'Draft', processing: 'Processing', failed: 'Failed' };

export function DesignCard({ d }: { d: DesignListItem }) {
  return (
    <Link href={`/dashboard/designs/${d.id}`} className="dcard">
      <div className="dthumb">
        {d.hasThumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`${API}/designs/${d.id}/thumbnail`} alt="" loading="lazy" />
        ) : (
          <div style={{ opacity: 0.3 }}><LogoMark size={48} letter={BRAND} /></div>
        )}
        {d.status === 'published' && d.views > 0 && (
          <span className="views"><I.eye width={13} /> {d.views}</span>
        )}
      </div>
      <div className="dmeta">
        <strong>{d.title}</strong>
        {d.price !== null && <span className="price">{inr(d.price)}</span>}
        <div className="dfoot">
          <span>{ago(d.createdAt)}</span>
          <span className={`dot-status ${d.status}`}>{STATUS[d.status]}</span>
        </div>
      </div>
    </Link>
  );
}

export function AddCard() {
  return (
    <Link href="/dashboard/upload" className="dcard add">
      <div><div className="plus">+</div>Add a design</div>
    </Link>
  );
}
