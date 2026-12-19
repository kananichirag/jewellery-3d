'use client';
import { useEffect, useState } from 'react';
import type * as THREE from 'three';
import { JewelleryStage, parseGlb } from '@j3d/materials';

/** A large, slowly turning round brilliant for the login / sign-up art panel. */
export default function DiamondHero() {
  const [model, setModel] = useState<THREE.Group | null>(null);
  const [stones, setStones] = useState<string[]>([]);
  useEffect(() => {
    Promise.all([fetch('/showcase/diamond.glb').then((r) => r.arrayBuffer()).then(parseGlb), fetch('/showcase/diamond.json').then((r) => r.json())])
      .then(([m, j]) => {
        setModel(m);
        setStones(j.stones);
      })
      .catch(() => {});
  }, []);
  if (!model) return null;
  return <JewelleryStage model={model} stoneKeys={stones} metal="wg" stone="dia" background="#0b0b0d" autoRotate fitRadius={1.9} fitTargetY={0} />;
}
