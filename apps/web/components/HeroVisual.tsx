'use client';
import dynamic from 'next/dynamic';
import { useState } from 'react';

const Showcase = dynamic(() => import('@/components/Showcase'));

/** Landing hero: a studio photograph first, swapped for the live 3D ring when the visitor asks. */
export default function HeroVisual() {
  const [live, setLive] = useState(false);
  if (live) return <Showcase />;
  return (
    <div className="showcase2 hero-photo reveal d2">
      <div className="sc-glow" />
      <img
        src="/showcase/hero-ring.webp"
        srcSet="/showcase/hero-ring-560.webp 560w, /showcase/hero-ring.webp 864w"
        sizes="(max-width: 900px) 90vw, 560px"
        width={864}
        height={864}
        alt="Yellow gold oval diamond engagement ring with a leaf-and-vine setting and pavé band"
        fetchPriority="high"
        decoding="async"
      />
      <button className="btn ghost hero-live" onClick={() => setLive(true)}>
        Spin it in live 3D
      </button>
    </div>
  );
}
