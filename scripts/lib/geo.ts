/**
 * Geometry kit for the procedural jewellery generators (all units mm).
 * Meshes are triangle soups with outward winding; write them with writeObj() as named groups,
 * so the upload pipeline turns each group into an editable part.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export type V = [number, number, number];
export const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V, s: number): V => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a: V): V => mul(a, 1 / (Math.hypot(...a) || 1));
export const rad = (d: number) => (d * Math.PI) / 180;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export class Group {
  verts: V[] = [];
  faces: [number, number, number][] = [];
  private index = new Map<string, number>();
  constructor(public name: string) {}
  private v(p: V) {
    const f = (n: number) => (Math.abs(n) < 5e-6 ? 0 : n).toFixed(5);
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

// ── Brilliant cut (round; stretched for the oval) ───────────────
export const TABLE = 0.56;
export const CROWN_H = (1 - TABLE) * Math.tan(rad(34));
export const PAV_H = Math.tan(rad(40.8));
export const GIRDLE = 0.03;
export const STAR = 0.5;
export const LOWER = 0.78;

/** Brilliant in local space: girdle radius 1, girdle centred on y = 0, table up. */
export function brilliantLocal(): { polys: V[][]; inside: V } {
  const g = (i: number, y: number): V => {
    const a = rad(i * 11.25);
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
  polys.push(Array.from({ length: 8 }, (_, j) => T(j)));
  for (let j = 0; j < 8; j++) {
    polys.push([T(j), T(j + 1), S(j)]);
    polys.push([T(j), S(j - 1), g(4 * j, top)], [T(j), g(4 * j, top), S(j)]);
    for (let k = 0; k < 4; k++) polys.push([S(j), g(4 * j + k, top), g(4 * j + k + 1, top)]);
    polys.push([g(4 * j, bot), L(j - 1), C], [g(4 * j, bot), C, L(j)]);
    for (let k = 0; k < 4; k++) polys.push([L(j), g(4 * j + k, bot), g(4 * j + k + 1, bot)]);
  }
  for (let i = 0; i < 32; i++) polys.push([g(i, top), g(i + 1, top), g(i + 1, bot), g(i, bot)]);
  return { polys, inside: [0, -0.2, 0] };
}
export const BRILLIANT = brilliantLocal();

/**
 * Place a brilliant with girdle radii rx (along ex) and rz (along ez); depth follows the
 * shorter radius, as in a real oval (total depth ≈ 60 % of its width).
 */
export function brilliant(grp: Group, at: V, rx: number, rz: number, up: V, spin = 0, fwd?: V) {
  const ey = norm(up);
  const ref: V = fwd ?? (Math.abs(ey[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]);
  let ex = norm(fwd ? sub(ref, mul(ey, dot(ref, ey))) : cross(ref, ey));
  let ez = cross(ex, ey);
  if (spin) {
    const c = Math.cos(spin), s = Math.sin(spin);
    [ex, ez] = [add(mul(ex, c), mul(ez, s)), add(mul(ex, -s), mul(ez, c))];
  }
  const ry = Math.min(rx, rz);
  const w = (p: V): V => add(at, add(add(mul(ex, p[0] * rx), mul(ey, p[1] * ry)), mul(ez, p[2] * rz)));
  const inside = w(BRILLIANT.inside);
  for (const poly of BRILLIANT.polys) grp.poly(poly.map(w), inside);
}
export const round = (grp: Group, at: V, d: number, up: V, spin = 0) => brilliant(grp, at, d / 2, d / 2, up, spin);

export function sphere(grp: Group, c: V, r: number, seg = 10, rings = 7) {
  const p = (i: number, j: number): V => {
    const th = (j / rings) * Math.PI, ph = (i / seg) * Math.PI * 2;
    return [c[0] + r * Math.sin(th) * Math.cos(ph), c[1] + r * Math.cos(th), c[2] + r * Math.sin(th) * Math.sin(ph)];
  };
  for (let i = 0; i < seg; i++) for (let j = 0; j < rings; j++) grp.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), c);
}

export const superellipse = (t: number, hw: number, hh: number, n = 4): [number, number] => {
  const c = Math.cos(t), s = Math.sin(t);
  return [hw * Math.sign(c) * Math.abs(c) ** (2 / n), hh * Math.sign(s) * Math.abs(s) ** (2 / n)];
};

/** Catmull-Rom curve through `pts`, t in [0, 1]. */
export function curve(pts: V[]) {
  return (t: number): V => {
    const n = pts.length - 1;
    const i = Math.min(Math.floor(t * n), n - 1);
    const u = t * n - i;
    const p0 = pts[Math.max(i - 1, 0)]!, p1 = pts[i]!, p2 = pts[i + 1]!, p3 = pts[Math.min(i + 2, n)]!;
    const f = (k: 0 | 1 | 2) =>
      0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u * u * u);
    return [f(0), f(1), f(2)];
  };
}

/** Tube along a smooth path; radius may taper (r0 → r1). Ends capped with spheres. */
export function tube(grp: Group, pts: V[], r0: number, r1 = r0, samples = 36, side = 16) {
  const cr = curve(pts);
  const path = Array.from({ length: samples + 1 }, (_, i) => cr(i / samples));
  const rAt = (i: number) => lerp(r0, r1, i / samples);
  let prevN: V | null = null;
  const rings = path.map((c, i) => {
    const tan = norm(sub(path[Math.min(i + 1, samples)]!, path[Math.max(i - 1, 0)]!));
    let nrm: V = prevN ?? norm(cross(tan, Math.abs(tan[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    nrm = norm(sub(nrm, mul(tan, dot(nrm, tan))));
    prevN = nrm;
    const bin = cross(tan, nrm);
    return Array.from({ length: side }, (_, k) => {
      const a = (k / side) * Math.PI * 2;
      return add(c, add(mul(nrm, rAt(i) * Math.cos(a)), mul(bin, rAt(i) * Math.sin(a))));
    });
  });
  for (let i = 0; i < samples; i++)
    for (let k = 0; k < side; k++)
      grp.quad(rings[i]![k]!, rings[i + 1]![k]!, rings[i + 1]![(k + 1) % side]!, rings[i]![(k + 1) % side]!, mul(add(path[i]!, path[i + 1]!), 0.5));
  sphere(grp, path[0]!, r0, side, 8);
  sphere(grp, path[samples]!, r1, side, 8);
}

/** Closed rail around an ellipse (radii ax along X, az along Z) at height y, rounded-rect profile. */
export function ovalRail(grp: Group, ax: number, az: number, y: number, hw: number, hh: number, seg = 160, side = 20, n = 3) {
  const P = (a: number): V => [ax * Math.cos(a), y, az * Math.sin(a)];
  const out = (a: number): V => norm([Math.cos(a) / ax, 0, Math.sin(a) / az]);
  const p = (i: number, k: number): V => {
    const a = (i / seg) * Math.PI * 2;
    const [dr, dy] = superellipse((k / side) * Math.PI * 2, hw, hh, n);
    return add(add(P(a), mul(out(a), dr)), [0, dy, 0]);
  };
  for (let i = 0; i < seg; i++) {
    const inside = P(((i + 0.5) / seg) * Math.PI * 2);
    for (let k = 0; k < side; k++) grp.quad(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1), inside);
  }
}

/** Points spaced evenly by arc length around an ellipse. Returns angle parameters. */
export function evenOnEllipse(ax: number, az: number, step: number, phase = 0): number[] {
  const N = 2000;
  const len: number[] = [0];
  for (let i = 1; i <= N; i++) {
    const a0 = ((i - 1) / N) * Math.PI * 2, a1 = (i / N) * Math.PI * 2;
    len.push(len[i - 1]! + Math.hypot(ax * (Math.cos(a1) - Math.cos(a0)), az * (Math.sin(a1) - Math.sin(a0))));
  }
  const total = len[N]!;
  const count = Math.round(total / step);
  const res: number[] = [];
  for (let k = 0; k < count; k++) {
    const target = ((k + phase) / count) * total;
    let i = 1;
    while (i < N && len[i]! < target) i++;
    res.push((i / N) * Math.PI * 2);
  }
  return res;
}

/**
 * An engraved leaf: pointed lens outline, domed top with a sunken midrib and side veins,
 * curled along its length and cupped across. `base` is the stem end, `dir` the tip direction,
 * `up` the face normal.
 */
export function leaf(grp: Group, base: V, dir: V, up: V, L: number, W: number, curl = 0.18, cup = 0.25, thick = 0.22) {
  const ex = norm(dir);
  const ey = norm(sub(up, mul(ex, dot(up, ex))));
  const ez = cross(ex, ey);
  const NU = 26, NV = 14;
  const width = (u: number) => W * Math.sin(Math.PI * u ** 0.85) ** 0.9;
  const mid = (u: number, v: number): V => {
    const w = width(u);
    const bend = curl * L * u * u + cup * w * v * v;
    return add(base, add(add(mul(ex, u * L), mul(ez, v * w)), mul(ey, bend)));
  };
  const height = (u: number, v: number) => {
    const dome = thick * (1 - v * v) * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, u * 1.15)));
    const midrib = 1 - 0.45 * Math.exp(-((v / 0.1) ** 2));
    const veins = 1 - 0.3 * Math.max(0, Math.cos(Math.PI * (7 * u - 2.2 * Math.abs(v)))) ** 10 * (Math.abs(v) > 0.12 ? 1 : 0);
    return dome * midrib * veins;
  };
  const top = (u: number, v: number) => add(mid(u, v), mul(ey, height(u, v)));
  const bot = (u: number, v: number) => add(mid(u, v), mul(ey, -0.35 * thick * (1 - v * v)));
  for (let i = 0; i < NU; i++)
    for (let j = 0; j < NV; j++) {
      const u0 = i / NU, u1 = (i + 1) / NU, v0 = -1 + (2 * j) / NV, v1 = -1 + (2 * (j + 1)) / NV;
      const inside = mid((u0 + u1) / 2, (v0 + v1) / 2);
      grp.quad(top(u0, v0), top(u1, v0), top(u1, v1), top(u0, v1), inside);
      grp.quad(bot(u0, v0), bot(u1, v0), bot(u1, v1), bot(u0, v1), inside);
    }
  sphere(grp, base, thick * 0.9, 10, 6); // stem joint
}


/** Radius of an ellipse (semi-axes ax along local x, az along local z) at polar angle a. */
export const ellipseR = (ax: number, az: number) => (a: number) => (ax * az) / Math.hypot(az * Math.cos(a), ax * Math.sin(a));

/**
 * Marquise outline: a lens made of two circular arcs, half-width w (local x), half-length h (local z,
 * the pointed ends). Returns the boundary distance from the centre at polar angle a.
 */
export function marquiseR(w: number, h: number) {
  const R = (w + (h * h) / w) / 2, c = ((h * h) / w - w) / 2;
  return (a: number) => {
    const ux = Math.cos(a), uz = Math.sin(a);
    let t = Infinity;
    for (const cx of [-c, c]) {
      const b = ux * cx; // u·C
      t = Math.min(t, b + Math.sqrt(b * b - cx * cx + R * R));
    }
    return t;
  };
}

/**
 * Any-outline brilliant (round, oval, marquise, pear…): the 57-facet round brilliant mapped radially
 * onto `outline(a)` (girdle radius at polar angle a). `depth` scales the height (use the half-width).
 */
export function brilliantShaped(grp: Group, at: V, outline: (a: number) => number, depth: number, up: V, fwd: V) {
  const ey = norm(up);
  const ex = norm(sub(fwd, mul(ey, dot(fwd, ey))));
  const ez = cross(ex, ey);
  const w = (p: V): V => {
    const a = Math.atan2(p[2], p[0]);
    const k = outline(a);
    return add(at, add(add(mul(ex, p[0] * k), mul(ey, p[1] * depth)), mul(ez, p[2] * k)));
  };
  const inside = w(BRILLIANT.inside);
  for (const poly of BRILLIANT.polys) grp.poly(poly.map(w), inside);
}

/**
 * Sweep a rounded-rectangle profile (hw across, hh up) along a closed path in the XZ plane at height y.
 * `path(t)` for t in [0, 1) returns [x, z]. Works for any convex outline.
 */
export function sweepClosed(grp: Group, path: (t: number) => [number, number], y: number, hw: number, hh: number, seg = 200, side = 16, n = 3) {
  const P = (t: number): V => { const [x, z] = path(((t % 1) + 1) % 1); return [x, y, z]; };
  const out = (t: number): V => {
    const T = sub(P(t + 1e-3), P(t - 1e-3));
    let o = norm(cross([0, 1, 0], T));
    if (dot(o, P(t)) < 0) o = mul(o, -1);
    return o;
  };
  const p = (i: number, k: number): V => {
    const t = i / seg;
    const [dr, dy] = superellipse((k / side) * Math.PI * 2, hw, hh, n);
    return add(add(P(t), mul(out(t), dr)), [0, dy, 0]);
  };
  for (let i = 0; i < seg; i++) {
    const inside = P((i + 0.5) / seg);
    for (let k = 0; k < side; k++) grp.quad(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1), inside);
  }
}

/** Parameters (t in [0,1)) spaced evenly by arc length along a closed path. */
export function evenAlong(path: (t: number) => [number, number], step: number, phase = 0.5): number[] {
  const N = 3000;
  const len = [0];
  let prev = path(0);
  for (let i = 1; i <= N; i++) {
    const q = path((i / N) % 1);
    len.push(len[i - 1]! + Math.hypot(q[0] - prev[0], q[1] - prev[1]));
    prev = q;
  }
  const total = len[N]!;
  const count = Math.max(1, Math.round(total / step));
  const res: number[] = [];
  let i = 1;
  for (let k = 0; k < count; k++) {
    const target = ((k + phase) / count) * total;
    while (i < N && len[i]! < target) i++;
    res.push(i / N);
  }
  return res;
}

/** A small round stone in a claw head: stone, a thin seat ring under the girdle, and `n` bead-tipped prongs. */
export function prongSetStone(stones: Group, metal: Group, beads: Group, at: V, d: number, up: V, n = 4, spin = 0) {
  const ey = norm(up);
  const ref: V = Math.abs(ey[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const ex = norm(cross(ref, ey));
  const ez = cross(ex, ey);
  round(stones, at, d, ey, spin);
  const r = d / 2;
  const seat: V[] = Array.from({ length: 25 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return add(at, add(add(mul(ex, Math.cos(a) * r * 0.82), mul(ez, Math.sin(a) * r * 0.82)), mul(ey, -r * 0.28)));
  });
  tube(metal, seat, d * 0.07, d * 0.07, 48, 8);
  for (let k = 0; k < n; k++) {
    const a = spin + Math.PI / n + (k / n) * Math.PI * 2;
    const dir = add(mul(ex, Math.cos(a)), mul(ez, Math.sin(a)));
    const foot = add(at, add(mul(dir, r * 0.9), mul(ey, -r * 0.95)));
    const top = add(at, add(mul(dir, r * 1.02), mul(ey, r * 0.18)));
    tube(metal, [foot, add(at, add(mul(dir, r * 1.06), mul(ey, -r * 0.3))), top], d * 0.085, d * 0.075, 10, 8);
    sphere(beads, add(at, add(mul(dir, r * 0.98), mul(ey, r * 0.24))), d * 0.11, 8, 6);
  }
}

/** Write groups to an OBJ (one `o`/`g` per group) and print a triangle summary. */
export function writeObj(file: string, comment: string, groups: Group[]) {
  let obj = `# ${comment} (units: mm)\n`;
  let base = 1;
  for (const g of groups) {
    obj += `o ${g.name}\ng ${g.name}\n`;
    for (const v of g.verts) obj += `v ${v[0].toFixed(5)} ${v[1].toFixed(5)} ${v[2].toFixed(5)}\n`;
    for (const f of g.faces) obj += `f ${f[0] + base} ${f[1] + base} ${f[2] + base}\n`;
    base += g.verts.length;
  }
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, obj);
  const tris = groups.reduce((a, g) => a + g.faces.length, 0);
  console.log(`${file}  ${tris.toLocaleString()} triangles, ${(obj.length / 1e6).toFixed(1)} MB`);
  for (const g of groups) console.log(`  ${g.name.padEnd(20)} ${g.faces.length.toLocaleString()} tris`);
}
