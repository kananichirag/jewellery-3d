/**
 * Runs in a Web Worker: gets a short-lived token, downloads the encrypted chunks,
 * decrypts them in memory and hands back one ArrayBuffer. The model is never a file or URL.
 */
import { decryptChunk, importKey } from '@j3d/crypto/browser';
import type { ViewerTokenResponse } from '@j3d/shared';

interface Start {
  api: string;
  linkId: string;
}

const sid = Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => b.toString(16).padStart(2, '0')).join('');

async function getToken(api: string, linkId: string): Promise<ViewerTokenResponse> {
  const r = await fetch(`${api}/v/${linkId}/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sid }),
    credentials: 'omit',
  });
  if (!r.ok) throw new Error(`token ${r.status}`);
  return r.json();
}

self.onmessage = async (ev: MessageEvent<Start>) => {
  const { api, linkId } = ev.data;
  try {
    let t = await getToken(api, linkId);
    let key = await importKey(t.key);
    const out = new Uint8Array(t.size);
    let done = 0;
    let next = 0;
    const CHUNK = Math.ceil(t.size / t.chunks);

    const fetchChunk = async (n: number, retry = true): Promise<void> => {
      const r = await fetch(`${api}/v/${linkId}/chunk/${n}`, { headers: { 'X-VT': t.token, 'X-VS': sid }, credentials: 'omit' });
      if (r.status === 401 && retry) {
        t = await getToken(api, linkId); // token expired (slow network): get a new one
        key = await importKey(t.key);
        return fetchChunk(n, false);
      }
      if (!r.ok) throw new Error(`chunk ${r.status}`);
      const plain = new Uint8Array(await decryptChunk(key, await r.arrayBuffer()));
      out.set(plain, n * CHUNK);
      done++;
      self.postMessage({ type: 'progress', value: done / t.chunks });
    };
    const lane = async () => {
      while (next < t.chunks) await fetchChunk(next++);
    };
    await Promise.all([lane(), lane(), lane(), lane()]);
    self.postMessage({ type: 'done', buffer: out.buffer }, { transfer: [out.buffer] });
  } catch (e) {
    self.postMessage({ type: 'error', message: String((e as Error).message ?? e) });
  }
};
