/** Turn any supported upload into RawParts (positions in world space, no names leaked downstream). */
import { NodeIO, type Accessor } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';
import { MeshoptDecoder } from 'meshoptimizer';
import type { RawPart } from './raw';

let ioPromise: Promise<NodeIO> | null = null;
export function getIO() {
  ioPromise ??= (async () => {
    await MeshoptDecoder.ready;
    return new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
      'draco3d.decoder': await draco3d.createDecoderModule(),
      'draco3d.encoder': await draco3d.createEncoderModule(),
      'meshopt.decoder': MeshoptDecoder,
    });
  })();
  return ioPromise;
}

// ── STL ──────────────────────────────────────────────────────────────
export function parseSTL(buf: Buffer): RawPart[] {
  let positions: Float32Array;
  const n = buf.length >= 84 ? buf.readUInt32LE(80) : 0;
  if (buf.length >= 84 && 84 + n * 50 === buf.length) {
    positions = new Float32Array(n * 9);
    for (let t = 0; t < n; t++) {
      const o = 84 + t * 50 + 12;
      for (let k = 0; k < 9; k++) positions[t * 9 + k] = buf.readFloatLE(o + k * 4);
    }
  } else {
    const nums: number[] = [];
    const re = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/g;
    const text = buf.toString('utf8');
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) nums.push(+m[1]!, +m[2]!, +m[3]!);
    positions = new Float32Array(nums);
  }
  const indices = new Uint32Array(positions.length / 3).map((_, i) => i);
  return [{ name: 'STL', positions, indices }];
}

// ── OBJ (groups + material changes become separate parts) ───────────
export function parseOBJ(buf: Buffer): RawPart[] {
  const verts: number[] = [];
  const parts = new Map<string, { name: string; hint: string; tris: number[] }>();
  let group = 'default';
  let mtl = '';
  const cur = () => {
    const key = `${group}|${mtl}`;
    let p = parts.get(key);
    if (!p) parts.set(key, (p = { name: mtl || group, hint: `${group} ${mtl}`, tris: [] }));
    return p;
  };
  for (const raw of buf.toString('utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (line.startsWith('v ')) {
      const [, x, y, z] = line.split(/\s+/);
      verts.push(+x!, +y!, +z!);
    } else if (line.startsWith('f ')) {
      const nv = verts.length / 3;
      const ids = line
        .split(/\s+/)
        .slice(1)
        .map((tok) => {
          const i = parseInt(tok.split('/')[0]!, 10);
          return i < 0 ? nv + i : i - 1;
        });
      const p = cur();
      for (let k = 1; k + 1 < ids.length; k++) p.tris.push(ids[0]!, ids[k]!, ids[k + 1]!);
    } else if (line.startsWith('o ') || line.startsWith('g ')) group = line.slice(2).trim() || 'default';
    else if (line.startsWith('usemtl ')) mtl = line.slice(7).trim();
  }
  const positions = new Float32Array(verts);
  return [...parts.values()]
    .filter((p) => p.tris.length)
    .map((p) => ({ name: p.name, hint: p.hint, positions, indices: new Uint32Array(p.tris) }))
    .map(compact);
}

/** Keep only the vertices a part uses. */
function compact(p: RawPart): RawPart {
  const map = new Map<number, number>();
  const pos: number[] = [];
  const idx = p.indices.map((v) => {
    let l = map.get(v);
    if (l === undefined) {
      l = pos.length / 3;
      map.set(v, l);
      pos.push(p.positions[v * 3]!, p.positions[v * 3 + 1]!, p.positions[v * 3 + 2]!);
    }
    return l;
  });
  return { ...p, positions: new Float32Array(pos), indices: idx };
}

// ── GLB / GLTF (world transforms baked in, everything else dropped) ──
export async function parseGLTF(buf: Buffer, ext: 'glb' | 'gltf'): Promise<RawPart[]> {
  const io = await getIO();
  const doc = ext === 'glb' ? await io.readBinary(new Uint8Array(buf)) : await io.readJSON({ json: JSON.parse(buf.toString('utf8')), resources: {} });
  const out: RawPart[] = [];
  const scene = doc.getRoot().getDefaultScene() ?? doc.getRoot().listScenes()[0];
  if (!scene) return out;
  const el: number[] = [];
  scene.traverse((node) => {
    const mesh = node.getMesh();
    if (!mesh) return;
    const m = node.getWorldMatrix();
    const pos: number[] = [];
    const idx: number[] = [];
    for (const prim of mesh.listPrimitives()) {
      if (prim.getMode() !== 4) continue; // triangles only
      const pa = prim.getAttribute('POSITION') as Accessor | null;
      if (!pa) continue;
      const base = pos.length / 3;
      for (let i = 0; i < pa.getCount(); i++) {
        pa.getElement(i, el);
        const [x, y, z] = el as [number, number, number];
        pos.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]);
      }
      const ia = prim.getIndices();
      if (ia) for (let i = 0; i < ia.getCount(); i++) idx.push(base + ia.getScalar(i));
      else for (let i = 0; i < pa.getCount(); i++) idx.push(base + i);
    }
    if (!idx.length) return;
    const matName = mesh.listPrimitives()[0]?.getMaterial()?.getName() ?? '';
    out.push({ name: node.getName() || mesh.getName() || 'Part', hint: `${node.getName()} ${mesh.getName()} ${matName}`, positions: new Float32Array(pos), indices: new Uint32Array(idx) });
  });
  return out;
}

// ── Rhino .3dm (only works if the file was saved with render meshes; MASTER_PLAN §7.1) ──
export async function parse3DM(buf: Buffer): Promise<RawPart[]> {
  const rhino3dm = (await import('rhino3dm')).default as unknown as () => Promise<any>;
  const rhino = await rhino3dm();
  const file = rhino.File3dm.fromByteArray(new Uint8Array(buf));
  if (!file) throw new UserError('Could not read this .3dm file');
  const layers = file.layers();
  const objs = file.objects();
  const out: RawPart[] = [];
  for (let i = 0; i < objs.count; i++) {
    const obj = objs.get(i);
    const geom = obj.geometry();
    const attrs = obj.attributes();
    const layerName = layers.get(attrs.layerIndex)?.name ?? '';
    const meshes: any[] = [];
    const t = geom.objectType;
    if (t === rhino.ObjectType.Mesh) meshes.push(geom);
    else if (t === rhino.ObjectType.Brep) {
      const faces = geom.faces();
      for (let f = 0; f < faces.count; f++) {
        const m = faces.get(f).getMesh(rhino.MeshType.Any);
        if (m) meshes.push(m);
      }
    } else if (t === rhino.ObjectType.Extrusion) {
      const m = geom.getMesh(rhino.MeshType.Any);
      if (m) meshes.push(m);
    }
    for (const m of meshes) {
      const j = m.toThreejsJSON();
      const p = j?.data?.attributes?.position?.array;
      if (!p?.length) continue;
      const ind = j.data.index?.array ?? Array.from({ length: p.length / 3 }, (_, k) => k);
      out.push({ name: attrs.name || layerName || 'Part', hint: `${attrs.name ?? ''} ${layerName}`, positions: new Float32Array(p), indices: new Uint32Array(ind) });
    }
  }
  if (!out.length) {
    throw new UserError(
      'This .3dm file has no render meshes, so it cannot be read without Rhino. In Rhino or MatrixGold, export as STL or GLB and upload that instead.',
    );
  }
  return out;
}

/** Errors whose message is safe and useful to show the jeweller. */
export class UserError extends Error {}
