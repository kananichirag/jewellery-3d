import { Worker } from 'bullmq';
import { Design, PROCESS_QUEUE, connectDb, deleteFile, loadFile, redisConnection, storeFile, type ProcessJob } from '@j3d/server-core';
import type { UploadExt } from '@j3d/shared';
import { UserError } from './parsers';
import { processModel } from './pipeline';

await connectDb();

const worker = new Worker<ProcessJob>(
  PROCESS_QUEUE,
  async (job) => {
    const design = await Design.findById(job.data.designId);
    if (!design?.originalFileId) return;
    const t0 = Date.now();
    try {
      const { data } = await loadFile(design.originalFileId);
      const res = await processModel(data, design.sourceFormat as UploadExt, String(design.businessId));
      const viewerFileId = await storeFile({ businessId: design.businessId, kind: 'viewer', data: Buffer.from(res.glb), mime: 'model/gltf-binary' });
      const old = design.viewerFileId;
      design.viewerFileId = viewerFileId;
      design.parts = res.parts as never;
      design.status = design.publishedAt && design.status !== 'failed' ? 'published' : 'draft';
      design.error = undefined;
      await design.save();
      if (old) await deleteFile(old);
      console.log(`✔ ${design._id}: ${res.parts.length} parts, ${res.stats.triangles} tris, ${(res.glb.length / 1024).toFixed(0)} KB, ${res.stats.sizeMm.join('×')} mm, ${Date.now() - t0} ms`);
    } catch (e) {
      const msg = e instanceof UserError ? e.message : 'We could not process this file. Try exporting it as STL or GLB.';
      console.error(`✘ ${design._id}:`, e);
      design.status = 'failed';
      design.error = msg;
      await design.save();
      if (!(e instanceof UserError)) throw e; // let BullMQ retry unexpected errors
    }
  },
  { connection: redisConnection(), concurrency: 1 },
);

worker.on('ready', () => console.log(`worker listening on "${PROCESS_QUEUE}"`));
for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, async () => {
    await worker.close();
    process.exit(0);
  });
}
