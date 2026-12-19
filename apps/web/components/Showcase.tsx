'use client';
import { useEffect, useState } from 'react';
import type * as THREE from 'three';
import { JewelleryStage, parseGlb } from '@j3d/materials';
import { MetalSwatch, StoneSwatch } from '@j3d/ui';

/** Landing page hero: a live, spinning two-tone ring the visitor can recolour. */
export default function Showcase() {
  const [model, setModel] = useState<THREE.Group | null>(null);
  const [meta, setMeta] = useState<{ stones: string[]; prongs: string[] } | null>(null);
  const [metal, setMetal] = useState('rg');
  const [stone, setStone] = useState('dia');

  useEffect(() => {
    Promise.all([fetch('/showcase/ring.glb').then((r) => r.arrayBuffer()).then(parseGlb), fetch('/showcase/ring.json').then((r) => r.json())])
      .then(([m, j]) => {
        setModel(m);
        setMeta(j);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="showcase2 reveal d2">
      <div className="sc-glow" />
      {model && meta && (
        <JewelleryStage
          model={model}
          stoneKeys={meta.stones}
          metal={metal}
          stone={stone}
          // two-tone: halo head (setting, prongs, beads) locked in white gold, like a real halo ring
          overrides={Object.fromEntries(meta.prongs.map((k) => [k, 'wg']))}
          background="#0c0c0e"
          fitRadius={1.15}
          fitTargetY={-0.2}
          autoRotate
        />
      )}
      <div className="sc-caption"><span>Live 3D</span> Halo ring with micro pavé · drag to turn</div>
      <div className="dock">
        {['yg', 'rg', 'wg', 'pt'].map((id) => (
          <button key={id} onClick={() => setMetal(id)} aria-label={id}>
            <MetalSwatch id={id} size={30} selected={metal === id} />
          </button>
        ))}
        <span className="sep" />
        {['dia', 'rub', 'eme', 'sap'].map((id) => (
          <button key={id} onClick={() => setStone(id)} aria-label={id}>
            <StoneSwatch id={id} size={30} selected={stone === id} />
          </button>
        ))}
      </div>
    </div>
  );
}
