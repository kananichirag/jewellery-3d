/** Check a file's real type by its content, not its extension (MASTER_PLAN §9.1). */
import type { UploadExt } from '@j3d/shared';

const head = (b: Buffer, n = 65536) => b.subarray(0, Math.min(n, b.length));
const isText = (b: Buffer) => !head(b, 8192).includes(0);

export function sniff(buf: Buffer, ext: UploadExt): boolean {
  switch (ext) {
    case 'glb':
      return buf.length > 20 && buf.toString('ascii', 0, 4) === 'glTF';
    case 'gltf': {
      if (!isText(buf)) return false;
      const s = head(buf).toString('utf8').trimStart();
      return s.startsWith('{') && s.includes('"asset"');
    }
    case 'stl': {
      if (buf.length >= 84) {
        const n = buf.readUInt32LE(80);
        if (84 + n * 50 === buf.length) return true; // binary STL
      }
      const s = head(buf).toString('utf8').trimStart().toLowerCase();
      return isText(buf) && s.startsWith('solid') && s.includes('facet');
    }
    case 'obj':
      return isText(buf) && /^v\s+-?[\d.]/m.test(head(buf).toString('utf8'));
    case '3dm':
      return buf.toString('ascii', 0, 23) === '3D Geometry File Format';
  }
}
