import { createHash, randomInt } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
import { OtpCode, User, env } from '@j3d/server-core';
import { audit } from '../lib/audit';
import { createSession, createUserWithBusiness, destroySession, hashPassword, requireAuth, verifyPassword } from '../lib/auth';
import { sendMail } from '../lib/mail';

const email = z.string().trim().toLowerCase().email().max(200);
const password = z.string().min(8, 'Password must be at least 8 characters').max(200);
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const strictLimit = { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } };

const google = env.GOOGLE_CLIENT_ID ? new OAuth2Client(env.GOOGLE_CLIENT_ID) : null;

export default async function authRoutes(app: FastifyInstance) {
  app.post('/auth/register', strictLimit, async (req, reply) => {
    const body = z
      .object({ name: z.string().trim().min(1).max(100), businessName: z.string().trim().min(1).max(120), email, password })
      .parse(req.body);
    if (await User.exists({ email: body.email })) return reply.code(409).send({ error: 'An account with this email already exists' });
    const user = await createUserWithBusiness({ ...body, passwordHash: await hashPassword(body.password) });
    const token = await createSession(req, reply, user._id);
    return { ok: true, token };
  });

  app.post('/auth/login', strictLimit, async (req, reply) => {
    const body = z.object({ email, password: z.string().min(1).max(200) }).parse(req.body);
    const user = await User.findOne({ email: body.email, deletedAt: null });
    // Same message whether the email exists or not
    if (!user || !(await verifyPassword(user.passwordHash, body.password))) {
      return reply.code(401).send({ error: 'Wrong email or password' });
    }
    const token = await createSession(req, reply, user._id);
    return { ok: true, token };
  });

  app.post('/auth/google', strictLimit, async (req, reply) => {
    if (!google) return reply.code(404).send({ error: 'Google Sign-In is not enabled' });
    const { credential } = z.object({ credential: z.string().min(10) }).parse(req.body);
    const ticket = await google.verifyIdToken({ idToken: credential, audience: env.GOOGLE_CLIENT_ID }).catch(() => null);
    const p = ticket?.getPayload();
    if (!p?.sub || !p.email || !p.email_verified) return reply.code(401).send({ error: 'Google sign-in failed' });
    let user = await User.findOne({ googleId: p.sub });
    if (!user) {
      user = await User.findOne({ email: p.email.toLowerCase(), deletedAt: null });
      if (user) {
        user.googleId = p.sub; // link Google to the existing (verified-email) account
        await user.save();
      } else {
        const name = p.name ?? p.email.split('@')[0]!;
        user = await createUserWithBusiness({ email: p.email.toLowerCase(), name, businessName: `${name}'s Jewellery`, googleId: p.sub });
      }
    }
    const token = await createSession(req, reply, user._id);
    return { ok: true, token };
  });

  /** Email OTP: one-time login code or password reset. Always answers ok (no account enumeration). */
  app.post('/auth/otp', { config: { rateLimit: { max: 5, timeWindow: '10 minutes' } } }, async (req) => {
    const body = z.object({ email, purpose: z.enum(['login', 'reset']) }).parse(req.body);
    const user = await User.findOne({ email: body.email, deletedAt: null }).lean();
    const recent = await OtpCode.countDocuments({ email: body.email, createdAt: { $gt: new Date(Date.now() - 3600_000) } });
    if (user && recent < 5) {
      const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
      await OtpCode.create({ email: body.email, purpose: body.purpose, codeHash: sha(`${body.email}:${code}`), expiresAt: new Date(Date.now() + 10 * 60_000) });
      const what = body.purpose === 'reset' ? 'reset your password' : 'log in';
      await sendMail(body.email, `${env.BRAND_NAME} code: ${code}`, `Your code to ${what} is ${code}. It expires in 10 minutes.\n\nIf you didn't ask for this, you can ignore this email.`);
    }
    return { ok: true };
  });

  app.post('/auth/otp/verify', strictLimit, async (req, reply) => {
    const body = z
      .object({ email, code: z.string().regex(/^\d{6}$/), purpose: z.enum(['login', 'reset']), newPassword: password.optional() })
      .parse(req.body);
    const otp = await OtpCode.findOne({ email: body.email, purpose: body.purpose, expiresAt: { $gt: new Date() } }).sort({ createdAt: -1 });
    if (!otp || otp.attempts >= 5) return reply.code(401).send({ error: 'Code expired. Ask for a new one.' });
    if (otp.codeHash !== sha(`${body.email}:${body.code}`)) {
      otp.attempts += 1;
      await otp.save();
      return reply.code(401).send({ error: 'Wrong code' });
    }
    await OtpCode.deleteMany({ email: body.email, purpose: body.purpose });
    const user = await User.findOne({ email: body.email, deletedAt: null });
    if (!user) return reply.code(401).send({ error: 'Account not found' });
    if (body.purpose === 'reset') {
      if (!body.newPassword) return reply.code(400).send({ error: 'New password required' });
      user.passwordHash = await hashPassword(body.newPassword);
      await user.save();
    }
    const token = await createSession(req, reply, user._id);
    return { ok: true, token };
  });

  app.post('/auth/logout', async (req, reply) => {
    await destroySession(req, reply);
    return { ok: true };
  });

  /** End a "Log in as" session and go back to the admin's own account (see POST /admin/users/:id/impersonate). */
  app.post('/auth/impersonate/stop', { preHandler: requireAuth }, async (req, reply) => {
    const admin = req.auth!.impersonator;
    if (!admin) return reply.code(400).send({ error: 'You are not viewing as another user' });
    audit(req, 'admin.impersonate.stop', String(req.auth!.user._id), { admin: admin.email });
    await destroySession(req, reply);
    await createSession(req, reply, admin._id);
    return { ok: true };
  });
}
