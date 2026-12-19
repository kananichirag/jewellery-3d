/**
 * Encrypted private file storage (MASTER_PLAN §9.1): every file gets its own AES-256-GCM key,
 * wrapped with the master key. Files live outside any web root and are only served by the API.
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Types } from 'mongoose';
import { decrypt, encrypt, generateKey, randomId, unwrapKey, wrapKey } from '@j3d/crypto/node';
import { masterKey, storageDir } from './config';
import { FileRec } from './models';

type Kind = 'original' | 'viewer' | 'image' | 'thumb' | 'logo';

export async function storeFile(opts: { businessId: Types.ObjectId | string; kind: Kind; data: Buffer; mime?: string }) {
  const id = randomId(16);
  const key = generateKey();
  const rel = join(String(opts.businessId), `${id}.enc`);
  await mkdir(join(storageDir, String(opts.businessId)), { recursive: true, mode: 0o700 });
  await writeFile(join(storageDir, rel), encrypt(opts.data, key, Buffer.from(id)), { mode: 0o600 });
  await FileRec.create({
    _id: id,
    ownerBusinessId: opts.businessId,
    kind: opts.kind,
    path: rel,
    mime: opts.mime,
    size: opts.data.length,
    sha256: createHash('sha256').update(opts.data).digest('hex'),
    encKeyWrapped: wrapKey(key, masterKey, id),
  });
  return id;
}

export async function loadFile(id: string): Promise<{ data: Buffer; mime?: string | null; ownerBusinessId: Types.ObjectId }> {
  const rec = await FileRec.findById(id).lean();
  if (!rec) throw new Error(`file ${id} not found`);
  const key = unwrapKey(rec.encKeyWrapped, masterKey, id);
  const data = decrypt(await readFile(join(storageDir, rec.path)), key, Buffer.from(id));
  return { data, mime: rec.mime, ownerBusinessId: rec.ownerBusinessId };
}

export async function deleteFile(id: string | null | undefined) {
  if (!id) return;
  const rec = await FileRec.findByIdAndDelete(id).lean();
  if (rec) await rm(join(storageDir, rec.path), { force: true });
}
