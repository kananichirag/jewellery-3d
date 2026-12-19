/** Minimal clamd INSTREAM client. Returns null when ClamAV isn't configured. */
import net from 'node:net';
import { env } from '@j3d/server-core';

export async function scanBuffer(buf: Buffer): Promise<{ clean: boolean; result: string } | null> {
  if (!env.CLAMAV_HOST) return null;
  return new Promise((resolve, reject) => {
    const sock = net.connect(env.CLAMAV_PORT, env.CLAMAV_HOST!);
    let out = '';
    sock.setTimeout(120_000, () => sock.destroy(new Error('clamd timeout')));
    sock.on('error', reject);
    sock.on('data', (d) => (out += d.toString()));
    sock.on('end', () => {
      const result = out.replace(/\0/g, '').trim();
      resolve({ clean: /:\s*OK$/.test(result), result });
    });
    sock.on('connect', () => {
      sock.write('zINSTREAM\0');
      const CH = 64 * 1024;
      for (let i = 0; i < buf.length; i += CH) {
        const part = buf.subarray(i, i + CH);
        const len = Buffer.alloc(4);
        len.writeUInt32BE(part.length);
        sock.write(len);
        sock.write(part);
      }
      sock.end(Buffer.alloc(4)); // zero-length chunk = end of stream
    });
  });
}
