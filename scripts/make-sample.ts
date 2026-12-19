/**
 * Generates test files in samples/: a solitaire ring with pavé stones.
 *   samples/ring.stl  – single mesh (tests auto split + grouping)
 *   samples/ring.obj  – named groups (tests name hints)
 */
import { mkdirSync, writeFileSync } from 'node:fs';

type Tri = [number[], number[], number[]];
const tris: { group: string; t: Tri }[] = [];

function torus(R: number, r: number, seg = 96, side = 24) {
  const p = (i: number, j: number) => {
    const u = (i / seg) * Math.PI * 2, v = (j / side) * Math.PI * 2;
    // band in the XY plane, finger hole along Z; flattened profile
    return [(R + r * Math.cos(v)) * Math.cos(u), (R + r * Math.cos(v)) * Math.sin(u), r * 1.6 * Math.sin(v)];
  };
  for (let i = 0; i < seg; i++)
    for (let j = 0; j < side; j++) {
      const a = p(i, j), b = p(i + 1, j), c = p(i + 1, j + 1), d = p(i, j + 1);
      tris.push({ group: 'Band', t: [a, b, c] }, { group: 'Band', t: [a, c, d] });
    }
}

/** Round brilliant-ish gem: table, crown, girdle, pavilion. Pointing outwards along +Y. */
function gem(cx: number, cy: number, cz: number, rad: number, name: string, n = 16) {
  const ring = (y: number, r: number, off = 0) => Array.from({ length: n }, (_, i) => {
    const a = ((i + off) / n) * Math.PI * 2;
    return [cx + r * Math.cos(a), cy + y, cz + r * Math.sin(a)];
  });
  const table = ring(rad * 0.6, rad * 0.55, 0.5);
  const girdleTop = ring(0.02 * rad, rad);
  const girdleBot = ring(-0.02 * rad, rad);
  const culet = [cx, cy - rad * 0.86, cz];
  const top = [cx, cy + rad * 0.6, cz];
  for (let i = 0; i < n; i++) {
    const k = (i + 1) % n;
    tris.push({ group: name, t: [top, table[k]!, table[i]!] });
    tris.push({ group: name, t: [table[i]!, table[k]!, girdleTop[k]!] }, { group: name, t: [table[i]!, girdleTop[k]!, girdleTop[i]!] });
    tris.push({ group: name, t: [girdleTop[i]!, girdleTop[k]!, girdleBot[k]!] }, { group: name, t: [girdleTop[i]!, girdleBot[k]!, girdleBot[i]!] });
    tris.push({ group: name, t: [girdleBot[i]!, girdleBot[k]!, culet] });
  }
}

/** Simple prong: thin box. */
function prong(x: number, y0: number, y1: number, z: number, w = 0.35) {
  const v = (dx: number, y: number, dz: number) => [x + dx, y, z + dz];
  const c = [v(-w, y0, -w), v(w, y0, -w), v(w, y0, w), v(-w, y0, w), v(-w, y1, -w), v(w, y1, -w), v(w, y1, w), v(-w, y1, w)];
  const f = [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]];
  for (const [a, b, d] of f) tris.push({ group: 'Prongs', t: [c[a!]!, c[b!]!, c[d!]!] });
}

const R = 9; // inner radius ~ 17 mm ring size
torus(R + 1, 1);
gem(0, R + 4.2, 0, 3, 'Diamond_Center', 32);
for (const [x, z] of [[2.2, 2.2], [-2.2, 2.2], [2.2, -2.2], [-2.2, -2.2]]) prong(x!, R + 1.5, R + 5.2, z!);
for (let i = 1; i <= 6; i++) for (const s of [1, -1]) {
  const a = Math.PI / 2 + s * (0.33 + i * 0.13);
  gem((R + 2) * Math.cos(a), (R + 2) * Math.sin(a) - 0.4, 0, 0.55, 'Diamond_Pave', 16);
}

mkdirSync('samples', { recursive: true });
// Binary STL
const stl = Buffer.alloc(84 + tris.length * 50);
stl.write('j3d sample ring', 0);
stl.writeUInt32LE(tris.length, 80);
tris.forEach(({ t }, i) => {
  const o = 84 + i * 50 + 12;
  t.flat().forEach((v, k) => stl.writeFloatLE(v, o + k * 4));
});
writeFileSync('samples/ring.stl', stl);
// OBJ with groups
let obj = '# j3d sample ring\n';
let vi = 1;
let cur = '';
for (const { group, t } of tris) {
  if (group !== cur) { obj += `g ${group}\n`; cur = group; }
  for (const v of t) obj += `v ${v.map((n) => n.toFixed(5)).join(' ')}\n`;
  obj += `f ${vi} ${vi + 1} ${vi + 2}\n`;
  vi += 3;
}
writeFileSync('samples/ring.obj', obj);
console.log(`samples/ring.stl + ring.obj: ${tris.length} triangles`);
