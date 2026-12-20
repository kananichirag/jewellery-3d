import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { Business, Design, Enquiry, FileRec, Session, ShareLink, User, ViewEvent, deleteFile } from '@j3d/server-core';
import { audit } from '../lib/audit';
import { destroySession, requireAuth, verifyPassword } from '../lib/auth';
import { getPlan } from '../lib/plans';

export default async function accountRoutes(app: FastifyInstance) {
  app.addHook('preHandler', requireAuth);

  app.get('/me', async (req) => {
    const { user, business, role, impersonator } = req.auth!;
    const plan = await getPlan(business.planCode);
    const designCount = await Design.countDocuments({ businessId: business._id });
    return {
      user: { id: user._id, email: user.email, name: user.name, hasPassword: !!user.passwordHash, hasGoogle: !!user.googleId, isAdmin: user.role === 'admin' },
      business: {
        id: business._id,
        name: business.name,
        whatsapp: business.whatsapp ?? '',
        website: business.website ?? '',
        suspended: !!business.suspended,
        brandColor: business.brandColor,
        allowedEmbedDomains: business.allowedEmbedDomains,
        role,
      },
      plan: { code: plan.code, name: plan.name, maxDesigns: plan.maxDesigns, maxUploadMb: plan.maxUploadMb, features: plan.features },
      usage: { designs: designCount },
      // Set while a platform admin is viewing this account with "Log in as"
      impersonatedBy: impersonator ? { email: impersonator.email, name: impersonator.name } : null,
    };
  });

  app.patch('/me', async (req) => {
    const body = z.object({ name: z.string().trim().min(1).max(100) }).parse(req.body);
    req.auth!.user.name = body.name;
    await req.auth!.user.save();
    return { ok: true };
  });

  app.patch('/business', async (req, reply) => {
    const { business, role } = req.auth!;
    if (role === 'staff') return reply.code(403).send({ error: 'Only owners and admins can change business settings' });
    const body = z
      .object({
        name: z.string().trim().min(1).max(120).optional(),
        whatsapp: z
          .string()
          .transform((v) => v.replace(/[^\d]/g, ''))
          .refine((v) => v === '' || (v.length >= 10 && v.length <= 15), 'Enter the number with country code, e.g. 91 98765 43210')
          .optional(),
        brandColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
        website: z
          .string()
          .trim()
          .max(200)
          .transform((v) => (v && !/^https?:\/\//i.test(v) ? `https://${v}` : v))
          .refine((v) => {
            if (!v) return true;
            try {
              const u = new URL(v);
              return (u.protocol === 'https:' || u.protocol === 'http:') && u.hostname.includes('.');
            } catch {
              return false;
            }
          }, 'Enter your shop website, e.g. www.yourshop.in')
          .optional(),
      })
      .parse(req.body);
    Object.assign(business, body);
    await business.save();
    audit(req, 'business.update', String(business._id), { fields: Object.keys(body) });
    return { ok: true };
  });

  /**
   * Account deletion (Play Store + DPDP requirement). Owners delete the whole business:
   * designs, encrypted files, links and analytics.
   */
  app.delete('/me', async (req, reply) => {
    const { user, business, role } = req.auth!;
    if (req.auth!.impersonator) return reply.code(403).send({ error: 'Not available while viewing as this user' });
    const body = z.object({ confirm: z.literal('DELETE'), password: z.string().optional() }).parse(req.body);
    if (user.passwordHash && !(await verifyPassword(user.passwordHash, body.password ?? ''))) {
      return reply.code(401).send({ error: 'Wrong password' });
    }
    audit(req, 'account.delete', String(user._id));
    if (role === 'owner') {
      const designs = await Design.find({ businessId: business._id }, { _id: 1 }).lean();
      const ids = designs.map((d) => d._id);
      const files = await FileRec.find({ ownerBusinessId: business._id }, { _id: 1 }).lean();
      for (const f of files) await deleteFile(f._id);
      await Promise.all([
        ShareLink.deleteMany({ designId: { $in: ids } }),
        ViewEvent.deleteMany({ designId: { $in: ids } }),
        Enquiry.deleteMany({ designId: { $in: ids } }),
        Design.deleteMany({ businessId: business._id }),
        Business.deleteOne({ _id: business._id }),
      ]);
    } else {
      await Business.updateOne({ _id: business._id }, { $pull: { members: { userId: user._id } } });
    }
    await destroySession(req, reply);
    await Session.deleteMany({ userId: user._id });
    await User.deleteOne({ _id: user._id });
    return { ok: true };
  });
}
