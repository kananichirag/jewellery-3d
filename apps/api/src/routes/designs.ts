import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import QRCode from 'qrcode';
import { z } from 'zod';
import { randomId } from '@j3d/crypto/node';
import { Design, Enquiry, ShareLink, ViewEvent, deleteFile, env, loadFile, storeFile } from '@j3d/server-core';
import { METAL_IDS, PUBLIC_ID_LENGTH, STONE_IDS, designPatchSchema, designSettingsSchema } from '@j3d/shared';
import { audit } from '../lib/audit';
import { requireAuth } from '../lib/auth';
import { processQueue } from '../lib/queue';

type IdReq = FastifyRequest<{ Params: { id: string } }>;

async function ownDesign(req: IdReq, reply: FastifyReply) {
  const d = await Design.findOne({ _id: req.params.id, businessId: req.auth!.business._id });
  if (!d) {
    reply.code(404).send({ error: 'Design not found' });
    return null;
  }
  return d;
}

const linkUrl = (id: string) => `${env.VIEWER_ORIGIN}/${id}`;
const priceOf = (d: { priceInfo?: unknown }) => {
  const a = (d.priceInfo as { amount?: unknown } | undefined)?.amount;
  return typeof a === 'number' ? a : null;
};
const TZ = 'Asia/Kolkata';
/** YYYY-MM-DD keys for the last `days` days in India time, oldest first. */
function dayKeys(days: number) {
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
  return Array.from({ length: days }, (_, i) => fmt.format(new Date(Date.now() - (days - 1 - i) * 86400_000)));
}

export default async function designRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireAuth);
  app.addContentTypeParser(['image/png', 'image/jpeg', 'image/webp'], { parseAs: 'buffer', bodyLimit: 2 * 1024 * 1024 }, (_r, b, done) =>
    done(null, b),
  );

  app.get('/designs', async (req) => {
    const designs = await Design.find({ businessId: req.auth!.business._id })
      .sort({ createdAt: -1 })
      .select('title category status thumbnailFileId createdAt error priceInfo')
      .lean();
    const links = await ShareLink.find({ designId: { $in: designs.map((d) => d._id) }, active: true }).lean();
    return designs.map((d) => {
      const l = links.find((x) => x.designId === d._id);
      return {
        id: d._id,
        title: d.title,
        category: d.category,
        status: d.status,
        error: d.error,
        hasThumbnail: !!d.thumbnailFileId,
        createdAt: d.createdAt,
        price: priceOf(d),
        link: l ? linkUrl(l._id) : null,
        views: l?.views ?? 0,
      };
    });
  });

  app.get('/designs/:id', async (req: IdReq, reply) => {
    const d = await ownDesign(req, reply);
    if (!d) return;
    const links = await ShareLink.find({ designId: d._id }).sort({ createdAt: -1 }).lean();
    return {
      id: d._id,
      title: d.title,
      category: d.category,
      status: d.status,
      error: d.error,
      sourceFormat: d.sourceFormat,
      price: priceOf(d),
      protectionLevel: d.protectionLevel,
      settings: d.settings,
      parts: d.parts,
      hasThumbnail: !!d.thumbnailFileId,
      links: links.map((l) => ({ id: l._id, url: linkUrl(l._id), active: l.active, views: l.views, expiresAt: l.expiresAt })),
    };
  });

  app.patch('/designs/:id', async (req: IdReq, reply) => {
    const d = await ownDesign(req, reply);
    if (!d) return;
    const body = designPatchSchema.parse(req.body);
    if (body.title !== undefined) d.title = body.title;
    if (body.category !== undefined) d.category = body.category;
    if (body.price !== undefined) {
      d.priceInfo = body.price === null ? {} : { amount: body.price, currency: 'INR' };
      d.markModified('priceInfo');
    }
    if (body.settings) {
      const merged = designSettingsSchema.parse({ ...(d.settings as object), ...body.settings });
      if (!merged.metalOptions.includes(merged.defaultMetal)) merged.metalOptions.unshift(merged.defaultMetal);
      if (!merged.stoneOptions.includes(merged.defaultStone)) merged.stoneOptions.unshift(merged.defaultStone);
      d.settings = merged;
    }
    if (body.parts) {
      const byKey = new Map(body.parts.map((p) => [p.meshKey, p]));
      for (const p of d.parts) {
        const u = byKey.get(p.meshKey);
        if (!u) continue;
        p.partType = u.partType;
        if (u.material !== undefined) {
          // A locked colour must match the part type: metal colours on metal parts, stones on stones
          const ok = u.material && (u.partType === 'metal' ? METAL_IDS : STONE_IDS).includes(u.material);
          p.material = ok ? u.material : undefined;
        }
      }
      d.markModified('parts');
    }
    await d.save();
    return { ok: true };
  });

  /** The owner's own preview model (viewer-quality GLB) for the editor. */
  app.get('/designs/:id/model', async (req: IdReq, reply) => {
    const d = await ownDesign(req, reply);
    if (!d) return;
    if (!d.viewerFileId) return reply.code(409).send({ error: 'Still processing' });
    const f = await loadFile(d.viewerFileId);
    return reply.header('Cache-Control', 'private, no-store').type('model/gltf-binary').send(f.data);
  });

  app.put('/designs/:id/thumbnail', async (req: IdReq, reply) => {
    const d = await ownDesign(req, reply);
    if (!d) return;
    const data = req.body as Buffer;
    const isImg = data?.length > 8 && (data.toString('hex', 0, 4) === '89504e47' || data.toString('hex', 0, 3) === 'ffd8ff' || data.toString('ascii', 8, 12) === 'WEBP');
    if (!isImg) return reply.code(400).send({ error: 'Not an image' });
    const old = d.thumbnailFileId;
    d.thumbnailFileId = await storeFile({ businessId: d.businessId, kind: 'thumb', data, mime: req.headers['content-type'] });
    await d.save();
    await deleteFile(old);
    return { ok: true };
  });

  app.get('/designs/:id/thumbnail', async (req: IdReq, reply) => {
    const d = await ownDesign(req, reply);
    if (!d) return;
    if (!d.thumbnailFileId) return reply.code(404).send({ error: 'No thumbnail' });
    const f = await loadFile(d.thumbnailFileId);
    return reply.header('Cache-Control', 'private, max-age=300').type(f.mime ?? 'image/png').send(f.data);
  });

  app.post('/designs/:id/reprocess', async (req: IdReq, reply) => {
    const d = await ownDesign(req, reply);
    if (!d) return;
    d.status = 'processing';
    d.error = undefined;
    await d.save();
    await processQueue.add('process', { designId: d._id }, { jobId: `${d._id}-${Date.now()}` });
    return { ok: true };
  });

  app.post('/designs/:id/publish', async (req: IdReq, reply) => {
    const d = await ownDesign(req, reply);
    if (!d) return;
    if (d.status === 'processing' || d.status === 'failed') return reply.code(409).send({ error: 'The design is not ready yet' });
    d.status = 'published';
    d.publishedAt = new Date();
    await d.save();
    const existing = await ShareLink.findOne({ designId: d._id, active: true }).lean();
    const linkId = existing?._id ?? (await ShareLink.create({ _id: randomId(PUBLIC_ID_LENGTH), designId: d._id, businessId: d.businessId }))._id;
    audit(req, 'design.publish', d._id);
    return { ok: true, link: { id: linkId, url: linkUrl(linkId) } };
  });

  app.post('/designs/:id/unpublish', async (req: IdReq, reply) => {
    const d = await ownDesign(req, reply);
    if (!d) return;
    d.status = 'draft';
    await d.save();
    audit(req, 'design.unpublish', d._id);
    return { ok: true };
  });

  /** Extra links, e.g. one per client. Password/expiry arrive in Phase 4; expiry already works. */
  app.post('/designs/:id/share-links', async (req: IdReq, reply) => {
    const d = await ownDesign(req, reply);
    if (!d) return;
    const body = z.object({ expiresAt: z.coerce.date().optional() }).parse(req.body ?? {});
    const link = await ShareLink.create({ _id: randomId(PUBLIC_ID_LENGTH), designId: d._id, businessId: d.businessId, expiresAt: body.expiresAt });
    return { id: link._id, url: linkUrl(link._id) };
  });

  app.delete<{ Params: { id: string; linkId: string } }>('/designs/:id/share-links/:linkId', async (req, reply) => {
    const d = await ownDesign(req as unknown as IdReq, reply);
    if (!d) return;
    await ShareLink.updateOne({ _id: req.params.linkId, designId: d._id }, { active: false });
    return { ok: true };
  });

  /** QR code for the share link: PNG, or a print-ready PDF display card (MASTER_PLAN §4.1). */
  app.get<{ Params: { id: string }; Querystring: { format?: string; link?: string } }>('/designs/:id/qr', async (req, reply) => {
    const d = await ownDesign(req, reply);
    if (!d) return;
    const link = await ShareLink.findOne({ designId: d._id, active: true, ...(req.query.link ? { _id: req.query.link } : {}) }).lean();
    if (!link) return reply.code(409).send({ error: 'Publish the design first' });
    const url = linkUrl(link._id);
    const png = await QRCode.toBuffer(url, { type: 'png', width: 1024, margin: 2, errorCorrectionLevel: 'M' });
    const safeName = d.title.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'design';
    if (req.query.format !== 'pdf') {
      return reply.type('image/png').header('Content-Disposition', `attachment; filename="${safeName}-qr.png"`).send(png);
    }
    // A6 card (105 × 148 mm) – fits display stands and price tags
    const mm = (v: number) => (v * 72) / 25.4;
    const pdf = await PDFDocument.create();
    const page = pdf.addPage([mm(105), mm(148)]);
    const font = await pdf.embedFont(StandardFonts.HelveticaBold);
    const small = await pdf.embedFont(StandardFonts.Helvetica);
    const img = await pdf.embedPng(png);
    const size = mm(75);
    page.drawImage(img, { x: (mm(105) - size) / 2, y: mm(48), width: size, height: size });
    const center = (text: string, y: number, f = font, s = 14) => {
      const t = text.length > 34 ? text.slice(0, 33) + '…' : text;
      page.drawText(t, { x: (mm(105) - f.widthOfTextAtSize(t, s)) / 2, y, size: s, font: f, color: rgb(0.1, 0.1, 0.1) });
    };
    center(req.auth!.business.name, mm(134), font, 13);
    center('Scan to view in 3D', mm(36), font, 14);
    center(d.title, mm(28), small, 11);
    center(url.replace(/^https?:\/\//, ''), mm(12), small, 8);
    return reply
      .type('application/pdf')
      .header('Content-Disposition', `attachment; filename="${safeName}-qr-card.pdf"`)
      .send(Buffer.from(await pdf.save()));
  });

  app.delete('/designs/:id', async (req: IdReq, reply) => {
    const d = await ownDesign(req, reply);
    if (!d) return;
    await Promise.all([deleteFile(d.originalFileId), deleteFile(d.viewerFileId), deleteFile(d.thumbnailFileId)]);
    await Promise.all([
      ShareLink.deleteMany({ designId: d._id }),
      ViewEvent.deleteMany({ designId: d._id }),
      Enquiry.deleteMany({ designId: d._id }),
      Design.deleteOne({ _id: d._id }),
    ]);
    audit(req, 'design.delete', d._id);
    return { ok: true };
  });

  app.get('/analytics/summary', async (req) => {
    const businessId = req.auth!.business._id;
    const designs = await Design.find({ businessId }).select('title').lean();
    const ids = designs.map((d) => d._id);
    const since = new Date(Date.now() - 30 * 86400_000);
    const [views, enquiries] = await Promise.all([
      ViewEvent.aggregate([{ $match: { designId: { $in: ids }, createdAt: { $gte: since } } }, { $group: { _id: '$designId', n: { $sum: 1 } } }]),
      Enquiry.aggregate([{ $match: { designId: { $in: ids }, createdAt: { $gte: since } } }, { $group: { _id: '$designId', n: { $sum: 1 } } }]),
    ]);
    const v = new Map(views.map((x) => [x._id, x.n]));
    const e = new Map(enquiries.map((x) => [x._id, x.n]));
    const rows = designs.map((d) => ({ id: d._id, title: d.title, views: v.get(d._id) ?? 0, enquiries: e.get(d._id) ?? 0 }));
    return {
      periodDays: 30,
      totals: { views: rows.reduce((a, r) => a + r.views, 0), enquiries: rows.reduce((a, r) => a + r.enquiries, 0) },
      designs: rows.sort((a, b) => b.views - a.views).slice(0, 20),
    };
  });

  /** Jeweller analytics: daily views + WhatsApp enquiries, per design, devices. ?days=7|30|90 */
  app.get('/analytics', async (req) => {
    const { days } = z.object({ days: z.coerce.number().int().refine((n) => [7, 30, 90].includes(n)).default(30) }).parse(req.query);
    const businessId = req.auth!.business._id;
    const designs = await Design.find({ businessId }).select('title status thumbnailFileId').lean();
    const ids = designs.map((d) => d._id);
    const since = new Date(Date.now() - days * 86400_000);
    const match = { designId: { $in: ids }, createdAt: { $gte: since } };
    const perDay = (M: typeof ViewEvent | typeof Enquiry) =>
      M.aggregate<{ _id: string; n: number }>([
        { $match: match },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TZ } }, n: { $sum: 1 } } },
      ]);
    const perDesign = (M: typeof ViewEvent | typeof Enquiry) =>
      M.aggregate<{ _id: string; n: number }>([{ $match: match }, { $group: { _id: '$designId', n: { $sum: 1 } } }]);
    const [vDay, eDay, vDesign, eDesign, devices] = await Promise.all([
      perDay(ViewEvent),
      perDay(Enquiry),
      perDesign(ViewEvent),
      perDesign(Enquiry),
      ViewEvent.aggregate<{ _id: string | null; n: number }>([{ $match: match }, { $group: { _id: '$device', n: { $sum: 1 } } }]),
    ]);
    const vd = new Map(vDay.map((x) => [x._id, x.n]));
    const ed = new Map(eDay.map((x) => [x._id, x.n]));
    const vg = new Map(vDesign.map((x) => [x._id, x.n]));
    const eg = new Map(eDesign.map((x) => [x._id, x.n]));
    const series = dayKeys(days).map((date) => ({ date, views: vd.get(date) ?? 0, enquiries: ed.get(date) ?? 0 }));
    const views = series.reduce((a, d) => a + d.views, 0);
    const enquiries = series.reduce((a, d) => a + d.enquiries, 0);
    return {
      days,
      totals: { views, enquiries, conversion: views ? enquiries / views : 0, designsLive: designs.filter((d) => d.status === 'published').length },
      series,
      devices: Object.fromEntries(devices.map((d) => [d._id ?? 'unknown', d.n])),
      designs: designs
        .map((d) => {
          const v = vg.get(d._id) ?? 0, e = eg.get(d._id) ?? 0;
          return { id: d._id, title: d.title, status: d.status, hasThumbnail: !!d.thumbnailFileId, views: v, enquiries: e, conversion: v ? e / v : 0 };
        })
        .sort((a, b) => b.views - a.views || b.enquiries - a.enquiries),
    };
  });
}
