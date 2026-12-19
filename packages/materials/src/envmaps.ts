/**
 * Procedural environments: no HDR files to download, nothing external.
 * Gems get their own high-contrast "studio" map (black + bright softboxes = sparkle);
 * metal gets softer light from drei Lightformers (see Stage.tsx). MASTER_PLAN §8.1.
 */
import * as THREE from 'three';

let gemEnv: THREE.Texture | null = null;

export function getGemEnvMap(): THREE.Texture {
  if (gemEnv) return gemEnv;
  const w = 1024, h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const bg = g.createLinearGradient(0, 0, 0, h);
  // Bright studio (the stage is white) with one dark band: diamonds read bright white
  // with crisp dark facet contrast, like a product photo, never grey or black
  bg.addColorStop(0, '#e4e4e8');
  bg.addColorStop(0.4, '#a4a4a8');
  bg.addColorStop(0.52, '#3a3a3e');
  bg.addColorStop(0.62, '#8a8a8e');
  bg.addColorStop(1, '#d0d0d4');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  const box = (x: number, y: number, bw: number, bh: number, a = 1) => {
    const gr = g.createRadialGradient(x + bw / 2, y + bh / 2, 0, x + bw / 2, y + bh / 2, Math.max(bw, bh) / 1.4);
    gr.addColorStop(0, `rgba(255,255,255,${a})`);
    gr.addColorStop(0.7, `rgba(255,255,255,${a * 0.9})`);
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(x, y, bw, bh);
  };
  // Big softboxes above and around, thin strip lights, small point sparkles
  box(380, 10, 260, 90);
  box(60, 150, 120, 200, 0.9);
  box(840, 150, 120, 200, 0.9);
  box(470, 180, 60, 160, 0.7);
  box(250, 60, 140, 70);
  box(640, 60, 140, 70);
  box(0, 0, w, 40, 0.6);
  for (let i = 0; i < 8; i++) box(i * 128 + 30, 420, 60, 14, 0.8);
  for (let i = 0; i < 40; i++) {
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.beginPath();
    g.arc((i * 997) % w, 120 + ((i * 613) % 260), 2 + (i % 3), 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  gemEnv = tex;
  return tex;
}
