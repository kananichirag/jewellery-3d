/**
 * Generates a detailed demo piece: a halo engagement ring with micro pavé.
 *   samples/micro-pave-halo-ring.obj   (millimetres, named groups → parts in the editor)
 *
 * - 6.5 mm (~1 ct) round brilliant centre stone with real brilliant proportions
 *   (table 57 %, crown angle 34.5°, pavilion angle 40.75°, 57 facets + faceted girdle)
 * - halo of 20 × 1.15 mm micro diamonds, tilted outward for sparkle
 * - two rows of 0.95 mm micro pavé down both shoulders (48 stones)
 * - bead (grain) settings, 4 claw prongs, gallery rails, comfort-fit shank (US size ~7)
 *
 * Run: pnpm showcase   then upload the .obj from the dashboard.
 */
import { mkdirSync, writeFileSync } from 'node:fs';

type V = [number, number, number];
const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V, s: number): V => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V): V => mul(a, 1 / (Math.hypot(...a) || 1));
const rad = (d: number) => (d * Math.PI) / 180;

class Group {
  verts: V[] = [];
  faces: [number, number, number][] = [];
  private index = new Map<string, number>();
  constructor(public name: string) {}
  private v(p: V) {
    const f = (n: number) => (Math.abs(n) < 5e-6 ? 0 : n).toFixed(5); // no '-0.00000' seams
    const k = `${f(p[0])},${f(p[1])},${f(p[2])}`;
    let i = this.index.get(k);
    if (i === undefined) {
      i = this.verts.length;
      this.verts.push(p);
      this.index.set(k, i);
    }
    return i;
  }
  /** Triangle wound so its normal points away from `inside`. */
  tri(a: V, b: V, c: V, inside: V) {
    const n = cross(sub(b, a), sub(c, a));
    if (Math.hypot(...n) < 1e-12) return;
    const centre = mul(add(add(a, b), c), 1 / 3);
    if (dot(n, sub(centre, inside)) < 0) [b, c] = [c, b];
    this.faces.push([this.v(a), this.v(b), this.v(c)]);
  }
  quad(a: V, b: V, c: V, d: V, inside: V) {
    this.tri(a, b, c, inside);
    this.tri(a, c, d, inside);
  }
  poly(pts: V[], inside: V) {
    for (let i = 1; i < pts.length - 1; i++) this.tri(pts[0]!, pts[i]!, pts[i + 1]!, inside);
  }
}

// ── Round brilliant ─────────────────────────────────────────────
const TABLE = 0.57; // table radius / girdle radius
const CROWN_H = (1 - TABLE) * Math.tan(rad(34.5));
const PAV_H = Math.tan(rad(40.75));
const GIRDLE = 0.035;
const STAR = 0.5; // star facets reach half way to the girdle
const LOWER = 0.77; // lower girdle facets reach 77 % towards the culet

/** Brilliant in local space: girdle radius 1, girdle centred on y = 0, table up. */
function brilliantLocal(): { polys: V[][]; inside: V } {
  const g = (i: number, y: number): V => {
    const a = rad(i * 11.25); // 32 girdle points
    return [Math.cos(a), y, Math.sin(a)];
  };
  const crownY = (r: number) => GIRDLE / 2 + (CROWN_H * (1 - r)) / (1 - TABLE);
  const pavY = (r: number) => -GIRDLE / 2 - PAV_H * (1 - r);
  const T = (j: number): V => {
    const a = rad(j * 45);
    return [TABLE * Math.cos(a), crownY(TABLE), TABLE * Math.sin(a)];
  };
  const rs = TABLE * Math.cos(rad(22.5)) + STAR * (1 - TABLE * Math.cos(rad(22.5)));
  const S = (j: number): V => {
    const a = rad(j * 45 + 22.5);
    return [rs * Math.cos(a), crownY(rs), rs * Math.sin(a)];
  };
  const rl = 1 - LOWER;
  const L = (j: number): V => {
    const a = rad(j * 45 + 22.5);
    return [rl * Math.cos(a), pavY(rl), rl * Math.sin(a)];
  };
  const C: V = [0, pavY(0), 0];
  const top = GIRDLE / 2, bot = -GIRDLE / 2;
  const polys: V[][] = [];
  polys.push(Array.from({ length: 8 }, (_, j) => T(j))); // table
  for (let j = 0; j < 8; j++) {
    polys.push([T(j), T(j + 1), S(j)]); // star
    polys.push([T(j), S(j - 1), g(4 * j, top)], [T(j), g(4 * j, top), S(j)]); // bezel (kite)
    for (let k = 0; k < 4; k++) polys.push([S(j), g(4 * j + k, top), g(4 * j + k + 1, top)]); // upper girdle
    polys.push([g(4 * j, bot), L(j - 1), C], [g(4 * j, bot), C, L(j)]); // pavilion main
    for (let k = 0; k < 4; k++) polys.push([L(j), g(4 * j + k, bot), g(4 * j + k + 1, bot)]); // lower girdle
  }
  for (let i = 0; i < 32; i++) polys.push([g(i, top), g(i + 1, top), g(i + 1, bot), g(i, bot)]); // faceted girdle
  return { polys, inside: [0, -0.2, 0] };
}
const BRILLIANT = brilliantLocal();

/** Place a brilliant: diameter d, girdle centre at `at`, table facing `up`. */
function brilliant(grp: Group, at: V, d: number, up: V, spin = 0) {
  const ey = norm(up);
  const ref: V = Math.abs(ey[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let ex = norm(cross(ref, ey));
  let ez = cross(ex, ey);
  if (spin) {
    const c = Math.cos(spin), s = Math.sin(spin);
    [ex, ez] = [add(mul(ex, c), mul(ez, s)), add(mul(ex, -s), mul(ez, c))];
  }
  const r = d / 2;
  const w = (p: V): V => add(at, add(add(mul(ex, p[0] * r), mul(ey, p[1] * r)), mul(ez, p[2] * r)));
  const inside = w(BRILLIANT.inside);
  for (const poly of BRILLIANT.polys) grp.poly(poly.map(w), inside);
}

function sphere(grp: Group, c: V, r: number, seg = 10, rings = 7) {
  const p = (i: number, j: number): V => {
    const th = (j / rings) * Math.PI, ph = (i / seg) * Math.PI * 2;
    return [c[0] + r * Math.sin(th) * Math.cos(ph), c[1] + r * Math.cos(th), c[2] + r * Math.sin(th) * Math.sin(ph)];
  };
  for (let i = 0; i < seg; i++) for (let j = 0; j < rings; j++) grp.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), c);
}

/** Rounded-rectangle (superellipse) profile point; t in [0, 2π). */
const superellipse = (t: number, hw: number, hh: number, n = 4): [number, number] => {
  const c = Math.cos(t), s = Math.sin(t);
  return [hw * Math.sign(c) * Math.abs(c) ** (2 / n), hh * Math.sign(s) * Math.abs(s) ** (2 / n)];
};

/** Tube along a smooth path (Catmull-Rom through `pts`), capped with spheres. */
function tube(grp: Group, pts: V[], r: number, samples = 28, side = 14) {
  const cr = (t: number): V => {
    const n = pts.length - 1;
    const i = Math.min(Math.floor(t * n), n - 1);
    const u = t * n - i;
    const p0 = pts[Math.max(i - 1, 0)]!, p1 = pts[i]!, p2 = pts[i + 1]!, p3 = pts[Math.min(i + 2, n)]!;
    const f = (k: 0 | 1 | 2) =>
      0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u * u * u);
    return [f(0), f(1), f(2)];
  };
  const path = Array.from({ length: samples + 1 }, (_, i) => cr(i / samples));
  let prevN: V | null = null;
  const rings = path.map((c, i) => {
    const tan = norm(sub(path[Math.min(i + 1, samples)]!, path[Math.max(i - 1, 0)]!));
    let nrm: V = prevN ?? norm(cross(tan, Math.abs(tan[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    nrm = norm(sub(nrm, mul(tan, dot(nrm, tan)))); // keep frame continuous
    prevN = nrm;
    const bin = cross(tan, nrm);
    return Array.from({ length: side }, (_, k) => {
      const a = (k / side) * Math.PI * 2;
      return add(c, add(mul(nrm, r * Math.cos(a)), mul(bin, r * Math.sin(a))));
    });
  });
  for (let i = 0; i < samples; i++)
    for (let k = 0; k < side; k++)
      grp.quad(rings[i]![k]!, rings[i + 1]![k]!, rings[i + 1]![(k + 1) % side]!, rings[i]![(k + 1) % side]!, mul(add(path[i]!, path[i + 1]!), 0.5));
  sphere(grp, path[0]!, r, side, 8);
  sphere(grp, path[samples]!, r, side, 8);
}

/** Ring swept around the vertical (Y) axis with a rounded-rectangle profile. */
function hoopY(grp: Group, rc: number, yc: number, hw: number, hh: number, seg = 180, side = 32, n = 4) {
  const p = (i: number, k: number): V => {
    const a = (i / seg) * Math.PI * 2;
    const [dr, dy] = superellipse((k / side) * Math.PI * 2, hw, hh, n);
    return [(rc + dr) * Math.cos(a), yc + dy, (rc + dr) * Math.sin(a)];
  };
  for (let i = 0; i < seg; i++) {
    const a = ((i + 0.5) / seg) * Math.PI * 2;
    const inside: V = [rc * Math.cos(a), yc, rc * Math.sin(a)];
    for (let k = 0; k < side; k++) grp.quad(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1), inside);
  }
}

// ── Dimensions (mm) ─────────────────────────────────────────────
const RI = 8.6; // inner radius → 17.2 mm diameter (≈ US 7 / India 15)
const TH = 1.7; // shank thickness
const W = 2.4; // shank width
const RO = RI + TH;
const CENTRE_D = 6.5;
const C_GIRDLE_Y = RO + 0.5 + (PAV_H + GIRDLE / 2) * (CENTRE_D / 2); // culet floats 0.5 mm above the shank
const HALO_D = 1.15, HALO_N = 20, HALO_R = 4.1;
const HALO_Y = C_GIRDLE_Y - 0.55;
const PAVE_D = 0.95;

const shank = new Group('Shank');
const halo = new Group('Halo_Setting');
const prongs = new Group('Prongs');
const beads = new Group('Bead_Setting');
const dCentre = new Group('Diamond_Center');
const dHalo = new Group('Diamond_Halo');
const dPave = new Group('Diamond_Pave');

// Shank: comfort-fit rounded band, finger hole along Z
{
  const seg = 360, side = 48, rc = RI + TH / 2;
  const p = (i: number, k: number): V => {
    const a = (i / seg) * Math.PI * 2;
    const [dz, dr] = superellipse((k / side) * Math.PI * 2, W / 2, TH / 2, 4.5);
    return [(rc + dr) * Math.cos(a), (rc + dr) * Math.sin(a), dz];
  };
  for (let i = 0; i < seg; i++) {
    const a = ((i + 0.5) / seg) * Math.PI * 2;
    const inside: V = [rc * Math.cos(a), rc * Math.sin(a), 0];
    for (let k = 0; k < side; k++) shank.quad(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1), inside);
  }
}

// Centre stone
brilliant(dCentre, [0, C_GIRDLE_Y, 0], CENTRE_D, [0, 1, 0], rad(22.5));

// Halo: frame, stones (tilted 12° outward), beads between stones
hoopY(halo, HALO_R, HALO_Y - 0.68, 0.76, 0.62);
for (let k = 0; k < HALO_N; k++) {
  const a = rad((k * 360) / HALO_N);
  const out: V = [Math.cos(a), 0, Math.sin(a)];
  const up = norm(add([0, 1, 0], mul(out, Math.tan(rad(12)))));
  brilliant(dHalo, [HALO_R * out[0], HALO_Y, HALO_R * out[2]], HALO_D, up);
  const b = rad(((k + 0.5) * 360) / HALO_N);
  for (const r of [HALO_R - 0.6, HALO_R + 0.62]) sphere(beads, [r * Math.cos(b), HALO_Y + 0.02, r * Math.sin(b)], 0.19, 8, 6);
}

// Four claw prongs: rise from inside the shank, splay out to grip the centre girdle, tip over the crown
for (const deg of [45, 135, 225, 315]) {
  const a = rad(deg);
  const at = (r: number, y: number): V => [r * Math.cos(a), y, r * Math.sin(a)];
  const foot: V = [Math.sign(Math.cos(a)) * 2.0, RO - 0.9, Math.sign(Math.sin(a)) * 0.75];
  tube(prongs, [foot, at(2.7, RO + 1.2), at(3.25, C_GIRDLE_Y - 1.4), at(3.42, C_GIRDLE_Y + 0.15), at(3.05, C_GIRDLE_Y + 0.62)], 0.33);
}
// Gallery rails tying the prongs together
hoopY(prongs, 2.95, RO + 1.55, 0.22, 0.22, 120, 14, 2);
hoopY(prongs, 3.3, C_GIRDLE_Y - 1.6, 0.2, 0.24, 120, 14, 2);

// Shoulder micro pavé: two rows down each side, beads on the rails and between rows
{
  const rStone = RO + 0.02;
  const step = (PAVE_D + 0.1) / rStone;
  const start = rad(31), end = rad(96);
  for (const side of [1, -1]) {
    for (let th = start, n = 0; th <= end; th += step, n++) {
      const up: V = [side * Math.sin(th), Math.cos(th), 0];
      for (const z of [-0.55, 0.55]) brilliant(dPave, [rStone * up[0], rStone * up[1], z], PAVE_D, up, rad(11.25 * n));
      const tb = th - step / 2;
      const bu: V = [side * Math.sin(tb), Math.cos(tb), 0];
      for (const z of [-1.07, 0, 1.07]) sphere(beads, [(RO + 0.04) * bu[0], (RO + 0.04) * bu[1], z], 0.17, 8, 6);
    }
  }
}

// ── Write OBJ ───────────────────────────────────────────────────
const groups = [shank, halo, prongs, beads, dCentre, dHalo, dPave];
let obj = '# Facetra demo: halo engagement ring with micro pavé (units: mm)\n';
let base = 1;
for (const g of groups) {
  obj += `o ${g.name}\ng ${g.name}\n`;
  for (const v of g.verts) obj += `v ${v[0].toFixed(5)} ${v[1].toFixed(5)} ${v[2].toFixed(5)}\n`;
  for (const f of g.faces) obj += `f ${f[0] + base} ${f[1] + base} ${f[2] + base}\n`;
  base += g.verts.length;
}
mkdirSync('samples', { recursive: true });
writeFileSync('samples/micro-pave-halo-ring.obj', obj);
const tris = groups.reduce((a, g) => a + g.faces.length, 0);
console.log(`samples/micro-pave-halo-ring.obj  ${tris.toLocaleString()} triangles, ${(obj.length / 1e6).toFixed(1)} MB`);
for (const g of groups) console.log(`  ${g.name.padEnd(15)} ${g.faces.length.toLocaleString()} tris`);

// ── A single large round brilliant (login page art) ─────────────
{
  const g = new Group('Diamond');
  brilliant(g, [0, 0, 0], 10, [0.35, 1, 0.2], rad(10));
  let o = '# Facetra demo: round brilliant (units: mm)\no Diamond\ng Diamond\n';
  for (const v of g.verts) o += `v ${v[0].toFixed(5)} ${v[1].toFixed(5)} ${v[2].toFixed(5)}\n`;
  for (const f of g.faces) o += `f ${f[0] + 1} ${f[1] + 1} ${f[2] + 1}\n`;
  writeFileSync('samples/diamond.obj', o);
  console.log(`samples/diamond.obj  ${g.faces.length} triangles`);
}
