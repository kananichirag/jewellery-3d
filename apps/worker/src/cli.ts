/** Debug: process a local file without DB/queue.  pnpm --filter @j3d/worker process-file <in> <out.glb> */
import { readFile, writeFile } from 'node:fs/promises';
import type { UploadExt } from '@j3d/shared';
import { processModel } from './pipeline';

const [inp, outp] = process.argv.slice(2);
if (!inp || !outp) throw new Error('usage: process-file <input> <output.glb>');
const res = await processModel(await readFile(inp), inp.split('.').pop()!.toLowerCase() as UploadExt, 'cli');
await writeFile(outp, res.glb);
console.log(JSON.stringify({ parts: res.parts, stats: res.stats, bytes: res.glb.length }, null, 2));
