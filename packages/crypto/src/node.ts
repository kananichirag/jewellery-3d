/**
 * AES-256-GCM helpers (Node). Wire format everywhere: iv(12) | ciphertext | tag(16)
 * – the same layout WebCrypto expects, so the browser can decrypt it directly.
 */
import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const IV_LEN = 12;
const TAG_LEN = 16;

export const generateKey = (): Buffer => randomBytes(32);

export function encrypt(plain: Buffer, key: Buffer, aad?: Buffer): Buffer {
  const iv = randomBytes(IV_LEN);
  const c = createCipheriv('aes-256-gcm', key, iv);
  if (aad) c.setAAD(aad);
  const body = Buffer.concat([c.update(plain), c.final()]);
  return Buffer.concat([iv, body, c.getAuthTag()]);
}

export function decrypt(data: Buffer, key: Buffer, aad?: Buffer): Buffer {
  if (data.length < IV_LEN + TAG_LEN) throw new Error('ciphertext too short');
  const iv = data.subarray(0, IV_LEN);
  const tag = data.subarray(data.length - TAG_LEN);
  const body = data.subarray(IV_LEN, data.length - TAG_LEN);
  const d = createDecipheriv('aes-256-gcm', key, iv);
  if (aad) d.setAAD(aad);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(body), d.final()]);
}

/** Wrap a per-file key with the master key (envelope encryption). AAD binds it to the file id. */
export const wrapKey = (fileKey: Buffer, masterKey: Buffer, fileId: string): string =>
  encrypt(fileKey, masterKey, Buffer.from(fileId)).toString('base64');

export const unwrapKey = (wrapped: string, masterKey: Buffer, fileId: string): Buffer =>
  decrypt(Buffer.from(wrapped, 'base64'), masterKey, Buffer.from(fileId));

export const hmac = (secret: Buffer | string, data: string): Buffer =>
  createHmac('sha256', secret).update(data).digest();

export function safeEqual(a: Buffer, b: Buffer): boolean {
  return a.length === b.length && timingSafeEqual(a, b);
}

const ALPHABET = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** Unbiased random ID from a 57-char alphabet (no look-alike characters). */
export function randomId(len: number): string {
  let out = '';
  while (out.length < len) {
    for (const b of randomBytes(len * 2)) {
      if (b < 228) out += ALPHABET[b % 57]; // 228 = 4*57, rejects bias
      if (out.length === len) break;
    }
  }
  return out;
}
