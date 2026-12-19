'use client';
import { useEffect, useState } from 'react';
import type * as THREE from 'three';
import { METALS, STONES } from '@j3d/shared';
import { JewelleryStage, parseGlb } from '@j3d/materials';
import { MetalSwatch, StoneSwatch } from '@j3d/ui';

const DOCK_METALS = ['yg', 'rg', 'wg', 'pt'];
const DOCK_STONES = ['dia', 'rub', 'eme', 'sap'];
const label = (list: { id: string; label: string }[], id: string) => list.find((x) => x.id === id)?.label ?? id;

/**
 * Landing page: a live, spinning two-tone halo ring the visitor can recolour (the same renderer buyers get).
 * `onReady` fires once the ring is really on screen; `onError` if the model can't be loaded. The parent shows the
 * loading state until then (see LiveStudio).
 */
export default function Showcase({ onReady, onError }: { onReady?: () => void; onError?: () => void } = {}) {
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
      .catch(() => onError?.());
  }, []);

  return (
    <div className="relative h-full w-full">
      {model && meta ? (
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
          onReady={onReady}
        />
      ) : null}

      <div className="pointer-events-none absolute top-4 left-4 inline-flex items-center gap-2 rounded-full border border-line-strong bg-black/50 px-3.5 py-1.5 text-[12px] text-ink-2 backdrop-blur sm:top-6 sm:left-6">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ice shadow-[0_0_10px_var(--ice)]" />
        Live 3D · drag to turn, pinch to zoom
      </div>

      <div className="absolute inset-x-3 bottom-3 grid gap-3 rounded-3xl border border-line-strong bg-[#121215]/85 p-3 backdrop-blur-md sm:inset-x-auto sm:left-1/2 sm:w-max sm:-translate-x-1/2 sm:rounded-full sm:px-4 sm:bottom-6">
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {DOCK_METALS.map((id) => (
            <button key={id} type="button" onClick={() => setMetal(id)} aria-label={label(METALS, id)} aria-pressed={metal === id} className="grid place-items-center rounded-full p-0.5">
              <MetalSwatch id={id} size={30} selected={metal === id} />
            </button>
          ))}
          <span className="mx-1.5 h-6 w-px bg-line-strong" />
          {DOCK_STONES.map((id) => (
            <button key={id} type="button" onClick={() => setStone(id)} aria-label={label(STONES, id)} aria-pressed={stone === id} className="grid place-items-center rounded-full p-0.5">
              <StoneSwatch id={id} size={30} selected={stone === id} />
            </button>
          ))}
          <span className="ml-2 hidden min-w-[150px] text-[12.5px] text-ink-2 sm:inline" aria-live="polite">
            {label(METALS, metal)} · {label(STONES, stone)}
          </span>
        </div>
      </div>
    </div>
  );
}
