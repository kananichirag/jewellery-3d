/** Browser side: decrypt iv(12)|ciphertext|tag(16) chunks with WebCrypto. Works in Web Workers. */

export async function importKey(rawBase64: string): Promise<CryptoKey> {
  const raw = Uint8Array.from(atob(rawBase64), (c) => c.charCodeAt(0));
  return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['decrypt']);
}

export async function decryptChunk(key: CryptoKey, data: ArrayBuffer): Promise<ArrayBuffer> {
  const iv = new Uint8Array(data, 0, 12);
  const body = new Uint8Array(data, 12);
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, body);
}
