'use client';
import { forwardRef, useEffect, useState } from 'react';
import type * as THREE from 'three';
import { JewelleryStage, parseGlb, type StageHandle } from '@j3d/materials';
import { BRAND } from '@/lib/config';
import { LogoMark } from '@j3d/ui';
import { api } from '@/lib/api';

interface Props {
  designId: string;
  version: number;
  stoneKeys: string[];
  overrides?: Record<string, string>;
  metal: string;
  stone: string;
  background: string;
  autoRotate: boolean;
  highlightKey: string | null;
  onPartClick: (k: string) => void;
}

/** Loads the owner's viewer-quality model and shows it in the shared jewellery stage. */
const EditorStage = forwardRef<StageHandle, Props>(function EditorStage({ designId, version, ...p }, ref) {
  const [model, setModel] = useState<THREE.Group | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    setModel(null);
    api<ArrayBuffer>(`/designs/${designId}/model`)
      .then(parseGlb)
      .then(setModel)
      .catch((e) => setErr(e.message));
  }, [designId, version]);
  if (err) return <div className="s-loading error">{err}</div>;
  if (!model)
    return (
      <div className="s-loading">
        <div><LogoMark size={54} letter={BRAND} /></div>
      </div>
    );
  return <JewelleryStage ref={ref} model={model} preserveDrawingBuffer {...p} />;
});
export default EditorStage;
