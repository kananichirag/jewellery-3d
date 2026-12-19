/**
 * Public viewer API – no login, minimal data (MASTER_PLAN §9.2 Level 1, §9.3, §15).
 *  GET  /v/:linkId/config    compiled viewer settings only
 *  POST /v/:linkId/token     ~60 s signed token + per-session AES key
 *  GET  /v/:linkId/chunk/:n  model chunk, re-encrypted with the session key
 *  GET  /e/:linkId           WhatsApp enquiry redirect (phone never in the API)
 *  GET  /v/:linkId/qr.svg    QR code of the public link ("View on phone")
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import QRCode from 'qrcode';
import { z } from 'zod';
import { encrypt } from '@j3d/crypto/node';
import { Business, Design, Enquiry, REPO_ROOT, ShareLink, ViewEvent, env, loadFile } from '@j3d/server-core';
import { VIEWER_CHUNK_SIZE, type ViewerTokenResponse } from '@j3d/shared';
import { compileViewerConfig } from '../lib/compile';
import { getPlan } from '../lib/plans';
import { issueToken, verifyToken } from '../lib/viewerToken';

type LinkReq = FastifyRequest<{ Params: { linkId: string } }>;
const LINK_RE = /^[A-Za-z0-9]{6,32}$/;

/** Small in-memory LRU of decrypted viewer models so chunk requests don't decrypt the whole file each time. */
const MAX_CACHE = 300 * 1024 * 1024;
const cache = new Map<string, Buffer>();
let cacheBytes = 0;
async function viewerBytes(fileId: string): Promise<Buffer> {
  const hit = cache.get(fileId);
  if (hit) {
    cache.delete(fileId);
    cache.set(fileId, hit);
    return hit;
  }
  const { data } = await loadFile(fileId);
  cache.set(fileId, data);
  cacheBytes += data.length;
  for (const [k, v] of cache) {
    if (cacheBytes <= MAX_CACHE) break;
    cache.delete(k);
    cacheBytes -= v.length;
  }
  return data;
}

/** Resolve link → published design, or reply 404/410. */
async function resolveLink(req: LinkReq, reply: FastifyReply) {
  const { linkId } = req.params;
  if (!LINK_RE.test(linkId)) return void reply.code(404).send({ error: 'Not found' });
  const link = await ShareLink.findById(linkId).lean();
  if (!link || !link.active) return void reply.code(404).send({ error: 'Not found' });
  if (link.expiresAt && link.expiresAt < new Date()) return void reply.code(410).send({ error: 'This link has expired' });
  const design = await Design.findById(link.designId).lean();
  if (!design || design.status !== 'published' || !design.viewerFileId) return void reply.code(404).send({ error: 'Not found' });
  const business = await Business.findById(design.businessId).lean();
  if (!business || business.suspended) return void reply.code(404).send({ error: 'Not found' });
  return { link, design, business };
}

/** Only our viewer origin may call the model endpoints (domain lock). */
function originOk(req: FastifyRequest) {
  const o = req.headers.origin;
  return o === env.VIEWER_ORIGIN;
}

const device = (ua = '') => (/tablet|ipad/i.test(ua) ? 'tablet' : /mobi|android|iphone/i.test(ua) ? 'mobile' : 'desktop');

export default async function viewerRoutes(app: FastifyInstance) {
  const noStore = async (_req: FastifyRequest, reply: FastifyReply) => {
    reply.header('Cache-Control', 'no-store');
  };
  app.addHook('onRequest', noStore);

  // Bot protection: few designs per minute per IP is plenty for a real buyer
  app.get('/v/:linkId/config', { config: { rateLimit: { max: 60, timeWindow: '1 minute' } } }, async (req: LinkReq, reply) => {
    const r = await resolveLink(req, reply);
    if (!r) return;
    const { business } = r;
    const plan = await getPlan(business.planCode);
    ShareLink.updateOne({ _id: r.link._id }, { $inc: { views: 1 } }).exec();
    ViewEvent.create({
      designId: r.design._id,
      linkId: r.link._id,
      country: (req.headers['cf-ipcountry'] as string) || undefined,
      device: device(req.headers['user-agent']),
    }).catch(() => {});
    const price = (r.design.priceInfo as { amount?: number } | undefined)?.amount;
    return compileViewerConfig({ title: r.design.title, settings: r.design.settings, parts: r.design.parts, business, plan, price });
  });

  // "View on phone": QR of this link's public URL. Doesn't count as a view.
  app.get('/v/:linkId/qr.svg', { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } }, async (req: LinkReq, reply) => {
    const r = await resolveLink(req, reply);
    if (!r) return;
    const svg = await QRCode.toString(`${env.VIEWER_ORIGIN}/${r.link._id}`, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#1c1814', light: '#ffffff' } });
    return reply.type('image/svg+xml').send(svg);
  });

  app.post('/v/:linkId/token', { config: { rateLimit: { max: 30, timeWindow: '1 minute' } } }, async (req: LinkReq, reply) => {
    if (!originOk(req)) return reply.code(403).send({ error: 'Forbidden' });
    const { sid } = z.object({ sid: z.string().regex(/^[A-Za-z0-9_-]{16,64}$/) }).parse(req.body);
    const r = await resolveLink(req, reply);
    if (!r) return;
    const bytes = await viewerBytes(r.design.viewerFileId!);
    const { token, key } = issueToken(r.link._id, sid);
    const res: ViewerTokenResponse = { token, key: key.toString('base64'), chunks: Math.ceil(bytes.length / VIEWER_CHUNK_SIZE), size: bytes.length };
    return res;
  });

  app.get<{ Params: { linkId: string; n: string } }>(
    '/v/:linkId/chunk/:n',
    { config: { rateLimit: { max: 1200, timeWindow: '1 minute' } } },
    async (req, reply) => {
      if (!originOk(req)) return reply.code(403).send({ error: 'Forbidden' });
      const token = String(req.headers['x-vt'] ?? '');
      const sid = String(req.headers['x-vs'] ?? '');
      const ok = verifyToken(token, req.params.linkId, sid);
      if (!ok) return reply.code(401).send({ error: 'Token expired' });
      const r = await resolveLink(req as unknown as LinkReq, reply);
      if (!r) return;
      const bytes = await viewerBytes(r.design.viewerFileId!);
      const n = Number(req.params.n);
      const start = n * VIEWER_CHUNK_SIZE;
      if (!Number.isInteger(n) || n < 0 || start >= bytes.length) return reply.code(416).send({ error: 'Bad chunk' });
      const chunk = bytes.subarray(start, Math.min(start + VIEWER_CHUNK_SIZE, bytes.length));
      return reply.type('application/octet-stream').send(encrypt(chunk, ok.key));
    },
  );

  app.get('/e/:linkId', { config: { rateLimit: { max: 20, timeWindow: '1 minute' } } }, async (req: LinkReq, reply) => {
    const r = await resolveLink(req, reply);
    if (!r) return;
    const { business } = r;
    if (!business.whatsapp) return reply.code(404).type('text/plain').send('Enquiries are not set up for this design.');
    Enquiry.create({ designId: r.design._id, linkId: r.link._id, channel: 'whatsapp' }).catch(() => {});
    const text = `Hi, I'm interested in "${r.design.title}" – ${env.VIEWER_ORIGIN}/${r.link._id}`;
    return reply.redirect(`https://wa.me/${business.whatsapp}?text=${encodeURIComponent(text)}`);
  });

  /**
   * Production only: nginx proxies v.yourdomain.com/<linkId> page loads here so each link gets its own
   * CSP frame-ancestors (dashboard + the business's approved embed domains). Static assets stay on nginx.
   */
  const viewerIndex = resolve(REPO_ROOT, 'apps/viewer/dist/index.html');
  app.get('/viewer-page/:linkId', async (req: LinkReq, reply) => {
    if (!existsSync(viewerIndex)) return reply.code(503).send('Viewer not built');
    const html = readFileSync(viewerIndex, 'utf8');
    let ancestors = [env.APP_ORIGIN];
    if (LINK_RE.test(req.params.linkId)) {
      const link = await ShareLink.findById(req.params.linkId).lean();
      if (link) {
        const business = await Business.findById(link.businessId).lean();
        ancestors = ancestors.concat(business?.allowedEmbedDomains ?? [], link.allowedDomains ?? []);
      }
    }
    const safe = ancestors.filter((a) => /^https?:\/\/[a-z0-9.-]+(:\d+)?$/i.test(a));
    return reply
      .header('Content-Security-Policy', `frame-ancestors 'self' ${safe.join(' ')}`)
      .header('Cache-Control', 'no-cache')
      .type('text/html')
      .send(html);
  });
}
