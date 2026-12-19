import type * as THREE from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

let loader: GLTFLoader | null = null;

/** Parse a GLB held in memory (never written anywhere as a file). Draco decoder is served from /draco/. */
export function parseGlb(data: ArrayBuffer, decoderPath = '/draco/'): Promise<THREE.Group> {
  if (!loader) {
    const draco = new DRACOLoader().setDecoderPath(decoderPath);
    loader = new GLTFLoader().setDRACOLoader(draco);
  }
  return new Promise((resolve, reject) => loader!.parse(data, '', (g) => resolve(g.scene), reject));
}
