/** Chunked, resumable uploads (MASTER_PLAN §7.2). */

import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { randomId } from '@j3d/crypto/node';
import { Design, Upload, storageDir, storeFile } from '@j3d/server-core';
import { ALLOWED_UPLOAD_EXT, DEFAULT_DESIGN_SETTINGS, PUBLIC_ID_LENGTH, UPLOAD_CHUNK_SIZE, type UploadExt } from '@j3d/shared';
import { audit } from '../lib/audit';
import { requireAuth } from '../lib/auth';
import { scanBuffer } from '../lib/clamav';
import { getPlan } from '../lib/plans';
import { processQueue } from '../lib/queue';
import { sniff } from '../lib/sniff';

const tmpDir = (id: string) => join(storageDir, '_tmp', id);

export default async function uploadRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireAuth);
  app.addContentTypeParser('application/octet-stream', { parseAs: 'buffer', bodyLimit: UPLOAD_CHUNK_SIZE + 1024 }, (_req, body, done) =>
    done(null, body),
  );

  app.post('/uploads', async (req, reply) => {
    const { business, user } = req.auth!;
    const body = z.object({ filename: z.string().min(1).max(255), size: z.number().int().positive() }).parse(req.body);
    const ext = body.filename.split('.').pop()?.toLowerCase() as UploadExt;
    if (!ALLOWED_UPLOAD_EXT.includes(ext)) {
      return reply.code(400).send({ error: `Unsupported file type. Use ${ALLOWED_UPLOAD_EXT.map((e) => '.' + e).join(', ')}` });
    }
    const plan = await getPlan(business.planCode);
    if (body.size > plan.maxUploadMb * 1024 * 1024) {
      return reply.code(413).send({ error: `File is larger than your plan's ${plan.maxUploadMb} MB limit` });
    }
    if (plan.maxDesigns !== null && (await Design.countDocuments({ businessId: business._id })) >= plan.maxDesigns) {
      return reply.code(402).send({ error: `Your ${plan.name} plan allows ${plan.maxDesigns} designs. Delete one or upgrade.` });
    }
    const id = randomId(16);
    const totalChunks = Math.ceil(body.size / UPLOAD_CHUNK_SIZE);
    await Upload.create({
      _id: id,
      businessId: business._id,
      userId: user._id,
      filename: body.filename,
      ext,
      size: body.size,
      chunkSize: UPLOAD_CHUNK_SIZE,
      totalChunks,
      expiresAt: new Date(Date.now() + 24 * 3600_000),
    });
    await mkdir(tmpDir(id), { recursive: true, mode: 0o700 });
    return { uploadId: id, chunkSize: UPLOAD_CHUNK_SIZE, totalChunks };
  });

  /** Resume support: which chunks has the server got? */
  app.get<{ Params: { id: string } }>('/uploads/:id', async (req, reply) => {
    const up = await Upload.findOne({ _id: req.params.id, businessId: req.auth!.business._id }).lean();
    if (!up) return reply.code(404).send({ error: 'Upload not found' });
    return { uploadId: up._id, totalChunks: up.totalChunks, receivedChunks: up.receivedChunks };
  });

  app.put<{ Params: { id: string }; Querystring: { index: string } }>('/uploads/:id/chunk', async (req, reply) => {
    const index = Number(req.query.index);
    const up = await Upload.findOne({ _id: req.params.id, businessId: req.auth!.business._id }).lean();
    if (!up) return reply.code(404).send({ error: 'Upload not found' });
    if (!Number.isInteger(index) || index < 0 || index >= up.totalChunks!) return reply.code(400).send({ error: 'Bad chunk index' });
    const data = req.body as Buffer;
    const expected = index === up.totalChunks! - 1 ? up.size! - index * up.chunkSize! : up.chunkSize!;
    if (!Buffer.isBuffer(data) || data.length !== expected) return reply.code(400).send({ error: 'Chunk size mismatch' });
    await writeFile(join(tmpDir(up._id), String(index)), data, { mode: 0o600 });
    await Upload.updateOne({ _id: up._id }, { $addToSet: { receivedChunks: index } });
    return { ok: true };
  });

  app.post<{ Params: { id: string } }>('/uploads/:id/complete', async (req, reply) => {
    const { business } = req.auth!;
    const body = z.object({ title: z.string().trim().min(1).max(120), category: z.string().trim().max(60).optional() }).parse(req.body);
    const up = await Upload.findOne({ _id: req.params.id, businessId: business._id }).lean();
    if (!up) return reply.code(404).send({ error: 'Upload not found' });
    if (up.receivedChunks.length !== up.totalChunks) {
      return reply.code(400).send({ error: 'Upload incomplete', receivedChunks: up.receivedChunks });
    }

    const parts: Buffer[] = [];
    for (let i = 0; i < up.totalChunks!; i++) parts.push(await readFile(join(tmpDir(up._id), String(i))));
    const file = Buffer.concat(parts);
    const cleanup = async () => {
      await rm(tmpDir(up._id), { recursive: true, force: true });
      await Upload.deleteOne({ _id: up._id });
    };

    if (file.length !== up.size || !sniff(file, up.ext as UploadExt)) {
      await cleanup();
      return reply.code(400).send({ error: `This doesn't look like a valid .${up.ext} file` });
    }
    const scan = await scanBuffer(file).catch((e) => {
      req.log.error(e, 'ClamAV scan failed');
      return { clean: false, result: 'scan error' };
    });
    if (scan === null) req.log.warn('CLAMAV_HOST not set – upload not virus-scanned');
    else if (!scan.clean) {
      await cleanup();
      audit(req, 'upload.rejected', up.filename ?? '', { scan: scan.result });
      return reply.code(400).send({ error: 'The file failed the security scan' });
    }

    const designId = randomId(PUBLIC_ID_LENGTH);
    const originalFileId = await storeFile({ businessId: business._id, kind: 'original', data: file, mime: `model/${up.ext}` });
    await Design.create({
      _id: designId,
      businessId: business._id,
      title: body.title,
      category: body.category ?? '',
      sourceFormat: up.ext,
      status: 'processing',
      originalFileId,
      settings: DEFAULT_DESIGN_SETTINGS,
    });
    await cleanup();
    await processQueue.add('process', { designId }, { jobId: designId });
    audit(req, 'design.upload', designId, { filename: up.filename, size: up.size });
    return { designId };
  });
}

