/**
 * Upload → viewer GLB (MASTER_PLAN §7.2):
 *  1. convert to meshes  2. fix units (mm) + centre  3. split parts, guess metal vs stone
 *  4. random mesh names  5. invisible per-account watermark  6. Draco compression
 * Encryption + storage happen in index.ts.
 */
import { createHash } from 'node:crypto';
import { Document } from '@gltf-transform/core';
import { KHRDracoMeshCompression } from '@gltf-transform/extensions';
import { draco } from '@gltf-transform/functions';
import { randomId } from '@j3d/crypto/node';
import type { UploadExt } from '@j3d/shared';
import { UserError, getIO, parse3DM, parseGLTF, parseOBJ, parseSTL } from './parsers';
import { bounds, creaseNormals, splitComponents, weld, type RawPart } from './raw';

export interface ProcessedPart {
  meshKey: string;
  label: string;
  partType: 'metal' | 'stone';
  triangles: number;
}
export interface ProcessResult {
  glb: Uint8Array;
  parts: ProcessedPart[];
  stats: { triangles: number; sizeMm: number[]; scaled: number };
}

const STONE_RE = /(diamond|gem|stone|ruby|emerald|sapphire|\bcz\b|zircon|brilliant|marquise|pear|oval|princess|baguette|cushion|solitaire|crystal|pearl|topaz|amethyst)/i;
const METAL_RE = /(metal|gold|silver|platinum|band|shank|prong|claw|setting|head|gallery|bezel|chain|basket)/i;
const MAX_PARTS = 200;

interface Part extends RawPart {
  type?: 'metal' | 'stone';
  count: number; // components merged into this part
}

export async function processModel(buf: Buffer, ext: UploadExt, watermarkSeed: string): Promise<ProcessResult> {
  // 1. Convert
  let raw: RawPart[];
  if (ext === 'stl') raw = parseSTL(buf);
  else if (ext === 'obj') raw = parseOBJ(buf);
  else if (ext === 'glb' || ext === 'gltf') raw = await parseGLTF(buf, ext);
  else raw = await parse3DM(buf);
  raw = raw.map((p) => ({ ...p, ...weld(p.positions, p.indices) })).filter((p) => p.indices.length > 0);
  if (!raw.length) throw new UserError('No 3D geometry found in this file.');

  // 2. Units + centre (bake into vertices)
  const all = bounds(concatPositions(raw));
  const maxDim = Math.max(...all.size);
  // Jewellery is ~5–200 mm. Below 1 unit the file is almost surely in metres; above 2000 likely microns.
  const scale = maxDim < 1 ? 1000 : maxDim > 2000 ? 0.001 : 1;
  const cx = (all.min[0]! + all.max[0]!) / 2, cy = (all.min[1]! + all.max[1]!) / 2, cz = (all.min[2]! + all.max[2]!) / 2;
  for (const p of raw) {
    for (let i = 0; i < p.positions.length; i += 3) {
      p.positions[i] = (p.positions[i]! - cx) * scale;
      p.positions[i + 1] = (p.positions[i + 1]! - cy) * scale;
      p.positions[i + 2] = (p.positions[i + 2]! - cz) * scale;
    }
  }
  const diag = all.diag * scale;

  // 3. Split + group + classify
  let parts: Part[];
  if (raw.length === 1) {
    // Single mesh (typical STL): split into connected pieces, group identical pieces (e.g. 24 pavé stones)
    const comps = splitComponents(raw[0]!.positions, raw[0]!.indices);
    parts = groupSimilar(comps, diag);
    // One piece in a named file (e.g. an OBJ group "Diamond"): keep the name so it can hint the type
    const only = raw[0]!;
    if (parts.length === 1 && only.name && !/^(stl|part)$/i.test(only.name)) parts[0] = { ...parts[0]!, name: only.name, hint: only.hint };
  } else {
    parts = raw.map((p) => ({ ...p, count: 1 }));
  }
  classify(parts, diag);
  if (parts.length > MAX_PARTS) parts = mergeByType(parts);

  // 4 + 5. Build a clean document: random names, no materials/metadata, watermark on metal
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene();
  const out: ProcessedPart[] = [];
  let metalIndex = 0;
  for (const p of parts) {
    const meshKey = randomId(8);
    const n = creaseNormals(p.positions, p.indices, p.type === 'stone' ? 1 : 35);
    if (p.type === 'metal' && metalIndex++ === 0) watermark(n.positions, n.normals, watermarkSeed, diag);
    const prim = doc
      .createPrimitive()
      .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(n.positions).setBuffer(buffer))
      .setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(n.normals).setBuffer(buffer))
      .setIndices(doc.createAccessor().setType('SCALAR').setArray(n.indices).setBuffer(buffer));
    const mesh = doc.createMesh(meshKey).addPrimitive(prim);
    scene.addChild(doc.createNode(meshKey).setMesh(mesh));
    out.push({ meshKey, label: p.name.replace(/[_-]+/g, ' ').trim().slice(0, 60) || 'Part', partType: p.type!, triangles: p.indices.length / 3 });
  }
  doc.getRoot().getAsset().generator = 'j3d';

  // 6. Draco (14-bit positions: fine for display, too lossy for casting – by design)
  doc.createExtension(KHRDracoMeshCompression).setRequired(true);
  await doc.transform(draco({ method: 'edgebreaker', quantizePosition: 14, quantizeNormal: 10 }));
  const io = await getIO();
  const glb = await io.writeBinary(doc);

  return {
    glb,
    parts: out,
    stats: { triangles: out.reduce((a, p) => a + p.triangles, 0), sizeMm: all.size.map((s) => +(s * scale).toFixed(2)), scaled: scale },
  };
}

function concatPositions(parts: { positions: Float32Array }[]) {
  const out = new Float32Array(parts.reduce((a, p) => a + p.positions.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p.positions, o);
    o += p.positions.length;
  }
  return out;
}

function mergeParts(list: { positions: Float32Array; indices: Uint32Array }[]) {
  const positions = concatPositions(list);
  const indices = new Uint32Array(list.reduce((a, p) => a + p.indices.length, 0));
  let vo = 0, io = 0;
  for (const p of list) {
    for (let i = 0; i < p.indices.length; i++) indices[io + i] = p.indices[i]! + vo;
    vo += p.positions.length / 3;
    io += p.indices.length;
  }
  return { positions, indices };
}

/** Group pieces with the same triangle count and size (e.g. identical stones) into one part. */
function groupSimilar(comps: { positions: Float32Array; indices: Uint32Array }[], diag: number): Part[] {
  const q = diag * 0.01;
  const groups = new Map<string, typeof comps>();
  for (const c of comps) {
    const s = bounds(c.positions).size.map((v) => Math.round(v / q)).sort((a, b) => a - b);
    const key = `${c.indices.length}|${s.join(',')}`;
    const g = groups.get(key);
    if (g) g.push(c);
    else groups.set(key, [c]);
  }
  let i = 0;
  return [...groups.values()]
    .map((g) => ({ ...mergeParts(g), count: g.length }))
    .sort((a, b) => b.indices.length - a.indices.length)
    .map((g) => ({ ...g, name: g.count > 1 ? `Group of ${g.count} pieces` : `Part ${++i}` }));
}

/** Guess metal vs stone. The jeweller confirms in the editor. */
function classify(parts: Part[], diag: number) {
  let largest = parts[0]!;
  let largestDiag = 0;
  for (const p of parts) {
    const b = bounds(p.positions);
    if (b.diag > largestDiag) {
      largestDiag = b.diag;
      largest = p;
    }
  }
  for (const p of parts) {
    const hint = `${p.name} ${p.hint ?? ''}`;
    if (STONE_RE.test(hint)) p.type = 'stone';
    else if (METAL_RE.test(hint)) p.type = 'metal';
  }
  for (const p of parts) {
    if (p.type) continue;
    if (p === largest) {
      p.type = 'metal';
      continue;
    }
    const tris = p.indices.length / 3 / p.count;
    const b = bounds(p.count > 1 ? firstPiece(p) : p.positions);
    const [lo, , hi] = [...b.size].sort((a, c) => a - c) as [number, number, number];
    const compact = lo / (hi || 1) > 0.35; // gems are chunky; prongs and wires are long and thin
    const small = b.diag < diag * 0.45;
    const facets = facetRatio(p.count > 1 ? firstPieceFull(p) : p);
    p.type = small && compact && tris < 4000 && (facets < 0.75 || p.count >= 3) ? 'stone' : 'metal';
  }
}

/** Positions of the first piece in a grouped part (pieces are concatenated in equal sizes). */
function firstPiece(p: Part) {
  return p.positions.subarray(0, p.positions.length / p.count);
}
function firstPieceFull(p: Part) {
  const vn = p.positions.length / 3 / p.count;
  const tn = p.indices.length / p.count;
  return { positions: p.positions.subarray(0, vn * 3), indices: p.indices.subarray(0, tn) };
}
/** Distinct face directions per triangle: low for flat-faceted gems, ~1 for smooth curved metal. */
function facetRatio(p: { positions: Float32Array; indices: Uint32Array }) {
  const set = new Set<string>();
  const P = p.positions, I = p.indices;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t]! * 3, b = I[t + 1]! * 3, c = I[t + 2]! * 3;
    const ux = P[b]! - P[a]!, uy = P[b + 1]! - P[a + 1]!, uz = P[b + 2]! - P[a + 2]!;
    const vx = P[c]! - P[a]!, vy = P[c + 1]! - P[a + 1]!, vz = P[c + 2]! - P[a + 2]!;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    set.add(`${Math.round((nx / l) * 50)},${Math.round((ny / l) * 50)},${Math.round((nz / l) * 50)}`);
  }
  return set.size / (I.length / 3 || 1);
}

function mergeByType(parts: Part[]): Part[] {
  return (['metal', 'stone'] as const)
    .map((type) => {
      const list = parts.filter((p) => p.type === type);
      if (!list.length) return null;
      return { ...mergeParts(list), name: type === 'metal' ? 'All metal' : 'All stones', type, count: list.length };
    })
    .filter(Boolean) as Part[];
}

/**
 * Invisible watermark (MASTER_PLAN §9.2): move ~48 vertices, chosen from the account's seed,
 * by ±0.02% of the model size along their normal. Invisible, but a leaked copy can be
 * compared against each account's pattern to trace its source.
 */
function watermark(pos: Float32Array, nrm: Float32Array, seed: string, diag: number) {
  const nv = pos.length / 3;
  if (nv < 100) return;
  const eps = diag * 2e-4;
  let h = createHash('sha256').update(seed).digest();
  for (let i = 0; i < 48; i++) {
    if (i % 8 === 0 && i) h = createHash('sha256').update(h).digest();
    const v = h.readUInt32LE((i % 8) * 4) % nv;
    const sign = (h[(i % 8) * 4]! & 1) === 0 ? 1 : -1;
    for (let k = 0; k < 3; k++) pos[v * 3 + k]! += nrm[v * 3 + k]! * eps * sign;
  }
}
