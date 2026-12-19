import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { marked } from 'marked';

const BRAND = process.env.NEXT_PUBLIC_BRAND_NAME ?? 'Facetra';
const DOMAIN = process.env.PUBLIC_DOMAIN ?? 'yourdomain.com';

/** Render a file from /docs (our own trusted content) with brand placeholders filled in. */
export async function renderDoc(name: string) {
  const md = await readFile(resolve(process.cwd(), '../../docs', name), 'utf8');
  return marked.parse(md.replaceAll('<Brand>', BRAND).replaceAll('yourdomain.com', DOMAIN));
}
