'use client';
import { api } from './api';
import { API } from './config';

/** Chunked, resumable upload (chunk size from the API, 4 MB; 3 retries each). Returns the new design id. */
export async function uploadDesign(file: File, title: string, onProgress: (p: number) => void): Promise<string> {
  const start = await api<{ uploadId: string; chunkSize: number; totalChunks: number }>('/uploads', {
    method: 'POST',
    json: { filename: file.name, size: file.size },
  });
  const { uploadId, chunkSize, totalChunks } = start;
  let done = 0;
  const sendChunk = async (i: number) => {
    const blob = file.slice(i * chunkSize, Math.min(file.size, (i + 1) * chunkSize));
    for (let attempt = 0; ; attempt++) {
      try {
        const r = await fetch(`${API}/uploads/${uploadId}/chunk?index=${i}`, {
          method: 'PUT',
          credentials: 'include',
          headers: { 'Content-Type': 'application/octet-stream' },
          body: blob,
        });
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? `chunk ${i} failed`);
        break;
      } catch (e) {
        if (attempt >= 3) throw e;
        await new Promise((res) => setTimeout(res, 1000 * 2 ** attempt));
      }
    }
    done++;
    onProgress(done / totalChunks);
  };
  let next = 0;
  const lane = async () => {
    while (next < totalChunks) await sendChunk(next++);
  };
  await Promise.all([lane(), lane()]);
  const res = await api<{ designId: string }>(`/uploads/${uploadId}/complete`, { method: 'POST', json: { title } });
  return res.designId;
}
