/** Minimal in-memory mesh used between parsing and GLB output. */
export interface RawPart {
  name: string;
  positions: Float32Array; // xyz
  indices: Uint32Array; // triangles
  /** Hint from the source (layer, material or object name) */
  hint?: string;
}

/** Merge identical vertices (by quantised position) so connectivity can be found. */
export function weld(positions: Float32Array, indices: Uint32Array, tol = 1e-5) {
  const map = new Map<string, number>();
  const out: number[] = [];
  const remap = new Uint32Array(positions.length / 3);
  const q = 1 / tol;
  for (let i = 0; i < positions.length / 3; i++) {
    const x = positions[i * 3]!, y = positions[i * 3 + 1]!, z = positions[i * 3 + 2]!;
    const k = `${Math.round(x * q)},${Math.round(y * q)},${Math.round(z * q)}`;
    let idx = map.get(k);
    if (idx === undefined) {
      idx = out.length / 3;
      map.set(k, idx);
      out.push(x, y, z);
    }
    remap[i] = idx;
  }
  const idx = new Uint32Array(indices.length);
  let n = 0;
  for (let t = 0; t < indices.length; t += 3) {
    const a = remap[indices[t]!]!, b = remap[indices[t + 1]!]!, c = remap[indices[t + 2]!]!;
    if (a === b || b === c || a === c) continue; // drop degenerate triangles
    idx[n++] = a;
    idx[n++] = b;
    idx[n++] = c;
  }
  return { positions: new Float32Array(out), indices: idx.slice(0, n) };
}

/** Split a welded mesh into connected components (union-find over shared vertices). */
export function splitComponents(positions: Float32Array, indices: Uint32Array): { positions: Float32Array; indices: Uint32Array }[] {
  const nv = positions.length / 3;
  const parent = new Int32Array(nv).map((_, i) => i);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]!]!;
      x = parent[x]!;
    }
    return x;
  };
  for (let t = 0; t < indices.length; t += 3) {
    const a = find(indices[t]!), b = find(indices[t + 1]!), c = find(indices[t + 2]!);
    parent[b] = a;
    parent[find(c)] = a;
  }
  const groups = new Map<number, number[]>();
  for (let t = 0; t < indices.length; t += 3) {
    const r = find(indices[t]!);
    let g = groups.get(r);
    if (!g) groups.set(r, (g = []));
    g.push(indices[t]!, indices[t + 1]!, indices[t + 2]!);
  }
  const out = [];
  for (const tri of groups.values()) {
    const local = new Map<number, number>();
    const pos: number[] = [];
    const idx = new Uint32Array(tri.length);
    tri.forEach((v, i) => {
      let l = local.get(v);
      if (l === undefined) {
        l = pos.length / 3;
        local.set(v, l);
        pos.push(positions[v * 3]!, positions[v * 3 + 1]!, positions[v * 3 + 2]!);
      }
      idx[i] = l;
    });
    out.push({ positions: new Float32Array(pos), indices: idx });
  }
  return out;
}

export function bounds(positions: Float32Array) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const v = positions[i + k]!;
      if (v < min[k]!) min[k] = v;
      if (v > max[k]!) max[k] = v;
    }
  }
  const size = max.map((v, k) => v - min[k]!);
  return { min, max, size, diag: Math.hypot(size[0]!, size[1]!, size[2]!) };
}

/**
 * Normals with a crease angle: smooth on curved metal, sharp on gem facets.
 * Returns non-indexed-safe output: vertices are split where a crease needs it.
 */
export function creaseNormals(positions: Float32Array, indices: Uint32Array, creaseDeg = 35) {
  const cos = Math.cos((creaseDeg * Math.PI) / 180);
  const nt = indices.length / 3;
  const fn = new Float32Array(nt * 3);
  const incident: number[][] = Array.from({ length: positions.length / 3 }, () => []);
  for (let t = 0; t < nt; t++) {
    const [a, b, c] = [indices[t * 3]!, indices[t * 3 + 1]!, indices[t * 3 + 2]!];
    const ax = positions[a * 3]!, ay = positions[a * 3 + 1]!, az = positions[a * 3 + 2]!;
    const ux = positions[b * 3]! - ax, uy = positions[b * 3 + 1]! - ay, uz = positions[b * 3 + 2]! - az;
    const vx = positions[c * 3]! - ax, vy = positions[c * 3 + 1]! - ay, vz = positions[c * 3 + 2]! - az;
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    fn.set([nx, ny, nz], t * 3);
    incident[a]!.push(t); incident[b]!.push(t); incident[c]!.push(t);
  }
  // One output vertex per (vertex, smoothing-group) pair
  const outPos: number[] = [];
  const outNrm: number[] = [];
  const outIdx = new Uint32Array(indices.length);
  const cacheKey = new Map<string, number>();
  for (let t = 0; t < nt; t++) {
    for (let k = 0; k < 3; k++) {
      const v = indices[t * 3 + k]!;
      let sx = 0, sy = 0, sz = 0;
      const members: number[] = [];
      for (const o of incident[v]!) {
        const d = fn[t * 3]! * fn[o * 3]! + fn[t * 3 + 1]! * fn[o * 3 + 1]! + fn[t * 3 + 2]! * fn[o * 3 + 2]!;
        if (d >= cos) {
          sx += fn[o * 3]!; sy += fn[o * 3 + 1]!; sz += fn[o * 3 + 2]!;
          members.push(o);
        }
      }
      const key = `${v}:${members.join(',')}`;
      let idx = cacheKey.get(key);
      if (idx === undefined) {
        const l = Math.hypot(sx, sy, sz) || 1;
        idx = outPos.length / 3;
        cacheKey.set(key, idx);
        outPos.push(positions[v * 3]!, positions[v * 3 + 1]!, positions[v * 3 + 2]!);
        outNrm.push(sx / l, sy / l, sz / l);
      }
      outIdx[t * 3 + k] = idx;
    }
  }
  return { positions: new Float32Array(outPos), normals: new Float32Array(outNrm), indices: outIdx };
}
