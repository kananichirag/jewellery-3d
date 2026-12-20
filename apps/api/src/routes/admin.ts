/**
 * Platform admin console API (Facetra team only).
 * Every route needs a logged-in user with users.role = 'admin' (grant with `pnpm make-admin <email>`).
 * Admins see business names, owner emails and counts. They never see CAD files or WhatsApp numbers.
 */
import type { FastifyInstance, FastifyRequest } from 'fastify';
import mongoose from 'mongoose';
import { z } from 'zod';
import { AuditLog, Business, Design, Enquiry, FileRec, Session, ShareLink, User, ViewEvent, loadFile } from '@j3d/server-core';
import { DEFAULT_PLANS } from '@j3d/shared';
import { audit } from '../lib/audit';
import { createSession, destroySession, requireAdmin, requireAuth } from '../lib/auth';
import { processQueue } from '../lib/queue';

const TZ = 'Asia/Kolkata';
const DAY = 86400_000;
const PLAN_CODES = DEFAULT_PLANS.map((p) => p.code) as [string, ...string[]];
const oid = z.string().regex(/^[a-f0-9]{24}$/);
const page = z.object({ q: z.string().trim().max(100).optional(), page: z.coerce.number().int().min(1).max(1000).default(1) });
const PAGE = 25;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function dayKeys(days: number) {
  const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
  return Array.from({ length: days }, (_, i) => fmt.format(new Date(Date.now() - (days - 1 - i) * DAY)));
}
const byDay = (field = '$createdAt') => ({ $dateToString: { format: '%Y-%m-%d', date: field, timezone: TZ } });

/** Views in the last 30 days per business (views are stored per design). */
async function viewsByBusiness(businessIds?: mongoose.Types.ObjectId[]) {
  const since = new Date(Date.now() - 30 * DAY);
  const designs = await Design.find(businessIds ? { businessId: { $in: businessIds } } : {}, { businessId: 1 }).lean();
  const owner = new Map(designs.map((d) => [d._id, String(d.businessId)]));
  const rows = await ViewEvent.aggregate<{ _id: string; n: number }>([
    { $match: { createdAt: { $gte: since }, designId: { $in: [...owner.keys()] } } },
    { $group: { _id: '$designId', n: { $sum: 1 } } },
  ]);
  const out = new Map<string, number>();
  for (const r of rows) {
    const b = owner.get(r._id);
    if (b) out.set(b, (out.get(b) ?? 0) + r.n);
  }
  return out;
}

const AUDIT_AREAS = ['account', 'admin', 'business', 'design', 'upload'] as const;

export default async function adminRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireAuth);
  app.addHook('preHandler', requireAdmin);

  app.get('/admin/overview', async () => {
    const since30 = new Date(Date.now() - 30 * DAY);
    const IST = 5.5 * 3600_000;
    const today = new Date(Math.floor((Date.now() + IST) / DAY) * DAY - IST); // start of today in India time
    const [users, businesses, suspended, designs, live, failed, processing, views30, enq30, viewsToday, storage, signups, viewSeries, enqSeries, failures] =
      await Promise.all([
        User.countDocuments({ deletedAt: null }),
        Business.countDocuments(),
        Business.countDocuments({ suspended: true }),
        Design.countDocuments(),
        Design.countDocuments({ status: 'published' }),
        Design.countDocuments({ status: 'failed' }),
        Design.countDocuments({ status: 'processing' }),
        ViewEvent.countDocuments({ createdAt: { $gte: since30 } }),
        Enquiry.countDocuments({ createdAt: { $gte: since30 } }),
        ViewEvent.countDocuments({ createdAt: { $gte: today } }),
        FileRec.aggregate<{ n: number }>([{ $group: { _id: null, n: { $sum: '$size' } } }]),
        User.aggregate<{ _id: string; n: number }>([{ $match: { createdAt: { $gte: since30 } } }, { $group: { _id: byDay(), n: { $sum: 1 } } }]),
        ViewEvent.aggregate<{ _id: string; n: number }>([{ $match: { createdAt: { $gte: since30 } } }, { $group: { _id: byDay(), n: { $sum: 1 } } }]),
        Enquiry.aggregate<{ _id: string; n: number }>([{ $match: { createdAt: { $gte: since30 } } }, { $group: { _id: byDay(), n: { $sum: 1 } } }]),
        Design.find({ status: 'failed' }).sort({ updatedAt: -1 }).limit(8).select('title error businessId updatedAt').lean(),
      ]);

    const vb = await viewsByBusiness();
    const topIds = [...vb.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
    const topBiz = await Business.find({ _id: { $in: topIds.map(([id]) => id) } }, { name: 1 }).lean();
    const failBiz = await Business.find({ _id: { $in: failures.map((f) => f.businessId) } }, { name: 1 }).lean();
    const name = (list: { _id: unknown; name: string }[], id: unknown) => list.find((b) => String(b._id) === String(id))?.name ?? '—';

    const s = new Map(signups.map((x) => [x._id, x.n]));
    const v = new Map(viewSeries.map((x) => [x._id, x.n]));
    const e = new Map(enqSeries.map((x) => [x._id, x.n]));

    // System health
    let redis = false;
    let queue = { waiting: 0, active: 0, failed: 0 };
    try {
      const c = await processQueue.getJobCounts('waiting', 'active', 'failed');
      queue = { waiting: c.waiting ?? 0, active: c.active ?? 0, failed: c.failed ?? 0 };
      redis = true;
    } catch {
      redis = false;
    }

    return {
      totals: { users, businesses, suspended, designs, live, failed, processing, views30, enquiries30: enq30, viewsToday, storageBytes: storage[0]?.n ?? 0 },
      series: dayKeys(30).map((date) => ({ date, signups: s.get(date) ?? 0, views: v.get(date) ?? 0, enquiries: e.get(date) ?? 0 })),
      topBusinesses: topIds.map(([id, views]) => ({ id, name: name(topBiz, id), views })),
      failures: failures.map((f) => ({ id: f._id, title: f.title, error: f.error ?? '', business: name(failBiz, f.businessId), at: f.updatedAt })),
      system: {
        api: true,
        mongo: mongoose.connection.readyState === 1,
        redis,
        queue,
        uptimeSec: Math.round(process.uptime()),
        memoryMb: Math.round(process.memoryUsage().rss / 1e6),
        node: process.version,
      },
    };
  });

  // ── Businesses ─────────────────────────────────────────────────
  app.get('/admin/businesses', async (req) => {
    const q = page.extend({ plan: z.enum(PLAN_CODES).optional(), status: z.enum(['active', 'suspended']).optional() }).parse(req.query);
    const filter: Record<string, unknown> = {};
    if (q.q) filter.name = { $regex: esc(q.q), $options: 'i' };
    if (q.plan) filter.planCode = q.plan;
    if (q.status) filter.suspended = q.status === 'suspended' ? true : { $ne: true };
    const [total, rows] = await Promise.all([
      Business.countDocuments(filter),
      Business.find(filter).sort({ createdAt: -1 }).skip((q.page - 1) * PAGE).limit(PAGE).lean(),
    ]);
    const owners = await User.find({ _id: { $in: rows.map((r) => r.ownerId) } }, { email: 1, name: 1 }).lean();
    const counts = await Design.aggregate<{ _id: mongoose.Types.ObjectId; n: number; live: number }>([
      { $match: { businessId: { $in: rows.map((r) => r._id) } } },
      { $group: { _id: '$businessId', n: { $sum: 1 }, live: { $sum: { $cond: [{ $eq: ['$status', 'published'] }, 1, 0] } } } },
    ]);
    const views = await viewsByBusiness(rows.map((r) => r._id));
    return {
      total,
      pageSize: PAGE,
      rows: rows.map((b) => {
        const o = owners.find((u) => String(u._id) === String(b.ownerId));
        const c = counts.find((x) => String(x._id) === String(b._id));
        return {
          id: b._id,
          name: b.name,
          ownerEmail: o?.email ?? '—',
          ownerName: o?.name ?? '',
          plan: b.planCode,
          suspended: !!b.suspended,
          designs: c?.n ?? 0,
          live: c?.live ?? 0,
          views30: views.get(String(b._id)) ?? 0,
          members: b.members.length,
          createdAt: b.createdAt,
        };
      }),
    };
  });

  app.get('/admin/businesses/:id', async (req, reply) => {
    const { id } = z.object({ id: oid }).parse(req.params);
    const b = await Business.findById(id).lean();
    if (!b) return reply.code(404).send({ error: 'Not found' });
    const members = await User.find({ _id: { $in: b.members.map((m) => m.userId) } }, { email: 1, name: 1 }).lean();
    const designs = await Design.find({ businessId: b._id }).sort({ createdAt: -1 }).limit(50).select('title status createdAt thumbnailFileId').lean();
    return {
      id: b._id,
      name: b.name,
      plan: b.planCode,
      suspended: !!b.suspended,
      website: b.website ?? '',
      hasWhatsapp: !!b.whatsapp,
      createdAt: b.createdAt,
      members: b.members.map((m) => {
        const u = members.find((x) => String(x._id) === String(m.userId));
        return { id: m.userId, email: u?.email ?? '—', name: u?.name ?? '', role: m.role };
      }),
      designs: designs.map((d) => ({ id: d._id, title: d.title, status: d.status, createdAt: d.createdAt, hasThumbnail: !!d.thumbnailFileId })),
    };
  });

  app.patch('/admin/businesses/:id', async (req, reply) => {
    const { id } = z.object({ id: oid }).parse(req.params);
    const body = z.object({ plan: z.enum(PLAN_CODES).optional(), suspended: z.boolean().optional() }).parse(req.body);
    const b = await Business.findById(id);
    if (!b) return reply.code(404).send({ error: 'Not found' });
    if (body.plan) b.planCode = body.plan;
    if (body.suspended !== undefined) b.suspended = body.suspended;
    await b.save();
    audit(req, 'admin.business.update', String(b._id), body);
    return { ok: true };
  });

  // ── Users ──────────────────────────────────────────────────────
  app.get('/admin/users', async (req) => {
    const q = page.extend({ role: z.enum(['admin', 'user']).optional(), signin: z.enum(['password', 'google', 'code']).optional() }).parse(req.query);
    const filter: Record<string, unknown> = { deletedAt: null };
    if (q.q) filter.$or = [{ email: { $regex: esc(q.q), $options: 'i' } }, { name: { $regex: esc(q.q), $options: 'i' } }];
    if (q.role) filter.role = q.role === 'admin' ? 'admin' : { $ne: 'admin' };
    // sign-in method: has a password / linked Google / neither (email code only)
    if (q.signin === 'password') filter.passwordHash = { $exists: true, $nin: [null, ''] };
    if (q.signin === 'google') filter.googleId = { $exists: true, $nin: [null, ''] };
    if (q.signin === 'code') filter.$and = [{ passwordHash: { $in: [null, ''] } }, { googleId: { $in: [null, ''] } }];
    const [total, rows] = await Promise.all([
      User.countDocuments(filter),
      User.find(filter).sort({ createdAt: -1 }).skip((q.page - 1) * PAGE).limit(PAGE).lean(),
    ]);
    const ids = rows.map((r) => r._id);
    const [biz, last] = await Promise.all([
      Business.find({ 'members.userId': { $in: ids } }, { name: 1, members: 1 }).lean(),
      // "Log in as" sessions are the admin's, not the user's: they don't count as the user's last login
      Session.aggregate<{ _id: mongoose.Types.ObjectId; at: Date }>([{ $match: { userId: { $in: ids }, impersonatorId: null } }, { $group: { _id: '$userId', at: { $max: '$createdAt' } } }]),
    ]);
    return {
      total,
      pageSize: PAGE,
      rows: rows.map((u) => {
        const b = biz.find((x) => x.members.some((m) => String(m.userId) === String(u._id)));
        return {
          id: u._id,
          email: u.email,
          name: u.name,
          admin: u.role === 'admin',
          business: b?.name ?? '—',
          businessId: b?._id ?? null,
          signIn: [u.passwordHash ? 'Password' : null, u.googleId ? 'Google' : null].filter(Boolean).join(' + ') || 'Email code',
          lastLogin: last.find((l) => String(l._id) === String(u._id))?.at ?? null,
          createdAt: u.createdAt,
        };
      }),
    };
  });

  app.patch('/admin/users/:id', async (req, reply) => {
    const { id } = z.object({ id: oid }).parse(req.params);
    const body = z.object({ admin: z.boolean().optional(), signOut: z.literal(true).optional() }).parse(req.body);
    const u = await User.findById(id);
    if (!u) return reply.code(404).send({ error: 'Not found' });
    if (body.admin !== undefined) {
      if (String(u._id) === String(req.auth!.user._id) && !body.admin) return reply.code(400).send({ error: 'You cannot remove your own admin access' });
      u.role = body.admin ? 'admin' : 'user';
      await u.save();
    }
    if (body.signOut) await Session.deleteMany({ userId: u._id });
    audit(req, 'admin.user.update', String(u._id), body);
    return { ok: true };
  });

  /**
   * Support access, "Log in as": swaps the admin's session for a short session as this user, so the admin sees their
   * dashboard exactly as they do. Passwords are never revealed (they are one-way hashes). Audited; the user's own
   * sessions are untouched; another admin can't be impersonated. POST /auth/impersonate/stop switches back.
   */
  app.post('/admin/users/:id/impersonate', async (req, reply) => {
    const { id } = z.object({ id: oid }).parse(req.params);
    const admin = req.auth!.user;
    if (req.auth!.impersonator) return reply.code(400).send({ error: 'Go back to your admin account first' });
    if (String(admin._id) === id) return reply.code(400).send({ error: 'This is your own account' });
    const u = await User.findById(id);
    if (!u || u.deletedAt) return reply.code(404).send({ error: 'Not found' });
    if (u.role === 'admin') return reply.code(400).send({ error: 'You cannot log in as another admin' });
    if (!(await Business.exists({ 'members.userId': u._id }))) return reply.code(400).send({ error: 'This user has no business yet' });
    audit(req, 'admin.impersonate.start', String(u._id), { email: u.email });
    await destroySession(req, reply);
    await createSession(req, reply, u._id, { impersonatorId: admin._id });
    return { ok: true };
  });

  // ── Designs ────────────────────────────────────────────────────
  app.get('/admin/designs', async (req) => {
    const q = page.extend({ status: z.enum(['processing', 'draft', 'published', 'failed']).optional() }).parse(req.query);
    const filter: Record<string, unknown> = {};
    if (q.status) filter.status = q.status;
    if (q.q) filter.title = { $regex: esc(q.q), $options: 'i' };
    const [total, rows] = await Promise.all([
      Design.countDocuments(filter),
      Design.find(filter).sort({ createdAt: -1 }).skip((q.page - 1) * PAGE).limit(PAGE).select('title status error businessId createdAt thumbnailFileId parts sourceFormat').lean(),
    ]);
    const biz = await Business.find({ _id: { $in: rows.map((r) => r.businessId) } }, { name: 1 }).lean();
    const links = await ShareLink.find({ designId: { $in: rows.map((r) => r._id) } }, { designId: 1, views: 1, active: 1 }).lean();
    return {
      total,
      pageSize: PAGE,
      rows: rows.map((d) => ({
        id: d._id,
        title: d.title,
        status: d.status,
        error: d.error ?? '',
        business: biz.find((b) => String(b._id) === String(d.businessId))?.name ?? '—',
        businessId: d.businessId,
        format: d.sourceFormat ?? '',
        triangles: d.parts.reduce((a, p) => a + (p.triangles ?? 0), 0),
        views: links.filter((l) => l.designId === d._id).reduce((a, l) => a + (l.views ?? 0), 0),
        hasThumbnail: !!d.thumbnailFileId,
        createdAt: d.createdAt,
      })),
    };
  });

  app.get('/admin/designs/:id/thumbnail', async (req: FastifyRequest<{ Params: { id: string } }>, reply) => {
    const d = await Design.findById(req.params.id).select('thumbnailFileId').lean();
    if (!d?.thumbnailFileId) return reply.code(404).send({ error: 'No thumbnail' });
    const f = await loadFile(d.thumbnailFileId);
    return reply.header('Cache-Control', 'private, max-age=300').type(f.mime ?? 'image/png').send(f.data);
  });

  /** Abuse / copyright: unpublish and switch off every link. The owner can see it in their dashboard. */
  app.post('/admin/designs/:id/takedown', async (req: FastifyRequest<{ Params: { id: string } }>, reply) => {
    const d = await Design.findById(req.params.id);
    if (!d) return reply.code(404).send({ error: 'Not found' });
    if (d.status === 'published') d.status = 'draft';
    await d.save();
    await ShareLink.updateMany({ designId: d._id }, { active: false });
    audit(req, 'admin.design.takedown', d._id);
    return { ok: true };
  });

  // ── Audit log ──────────────────────────────────────────────────
  app.get('/admin/audit', async (req) => {
    // area = the action's prefix (account.*, admin.*, business.*, design.*, upload.*)
    const q = page.extend({ area: z.enum(AUDIT_AREAS).optional() }).parse(req.query);
    const filter: Record<string, unknown> = {};
    const parts: Record<string, unknown>[] = [];
    if (q.q) parts.push({ action: { $regex: esc(q.q), $options: 'i' } });
    if (q.area) parts.push({ action: { $regex: `^${q.area}\\.` } });
    if (parts.length) filter.$and = parts;
    const [total, rows] = await Promise.all([
      AuditLog.countDocuments(filter),
      AuditLog.find(filter).sort({ createdAt: -1 }).skip((q.page - 1) * 50).limit(50).lean(),
    ]);
    const users = await User.find({ _id: { $in: rows.map((r) => r.userId).filter(Boolean) } }, { email: 1 }).lean();
    return {
      total,
      pageSize: 50,
      rows: rows.map((r) => ({
        id: r._id,
        at: r.createdAt,
        actor: users.find((u) => String(u._id) === String(r.userId))?.email ?? 'system',
        action: r.action,
        target: r.target ?? '',
        ip: r.ip ?? '',
      })),
    };
  });
}
