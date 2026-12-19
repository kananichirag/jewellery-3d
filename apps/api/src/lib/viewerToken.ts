/**
 * Short-lived viewer tokens (MASTER_PLAN §9.2 Level 1).
 * token = base64url(payload).base64url(hmac). Stateless; the per-session AES key is derived from the nonce.
 */
import { hmac, randomId, safeEqual } from '@j3d/crypto/node';
import { env } from '@j3d/server-core';
import { VIEWER_TOKEN_TTL_S } from '@j3d/shared';

const secret = Buffer.from(env.VIEWER_TOKEN_SECRET, 'base64');

interface Payload {
  l: string; // link id
  s: string; // viewer session id
  n: string; // nonce
  e: number; // expiry (unix s)
}

export function issueToken(linkId: string, sid: string) {
  const p: Payload = { l: linkId, s: sid, n: randomId(16), e: Math.floor(Date.now() / 1000) + VIEWER_TOKEN_TTL_S };
  const body = Buffer.from(JSON.stringify(p)).toString('base64url');
  const sig = hmac(secret, body).toString('base64url');
  return { token: `${body}.${sig}`, key: sessionKey(p.n) };
}

export function verifyToken(token: string, linkId: string, sid: string): { key: Buffer } | null {
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  if (!safeEqual(hmac(secret, body), Buffer.from(sig, 'base64url'))) return null;
  let p: Payload;
  try {
    p = JSON.parse(Buffer.from(body, 'base64url').toString());
  } catch {
    return null;
  }
  if (p.l !== linkId || p.s !== sid || p.e < Date.now() / 1000) return null;
  return { key: sessionKey(p.n) };
}

const sessionKey = (nonce: string) => hmac(secret, `chunk-key:${nonce}`); // 32 bytes
