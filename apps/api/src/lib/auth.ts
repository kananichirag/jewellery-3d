import { createHash, randomBytes } from 'node:crypto';
import argon2 from 'argon2';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { Types } from 'mongoose';
import { Business, Session, User, env, isProd } from '@j3d/server-core';

export const SESSION_COOKIE = 'sid';
const SESSION_DAYS = 30;
/** "Log in as" support sessions are short: an admin looks, fixes, and goes back. */
export const IMPERSONATION_HOURS = 2;

type UserH = ReturnType<(typeof User)['hydrate']>;
type BusinessH = ReturnType<(typeof Business)['hydrate']>;
export interface AuthCtx {
  user: UserH;
  business: BusinessH;
  role: 'owner' | 'admin' | 'staff';
  via: 'cookie' | 'bearer';
  /** The platform admin behind a "Log in as" session (support access), if any. */
  impersonator?: UserH;
}
declare module 'fastify' {
  interface FastifyRequest {
    auth?: AuthCtx;
  }
}

// Argon2id with OWASP-recommended parameters
export const hashPassword = (pw: string) =>
  argon2.hash(pw, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
export const verifyPassword = (hash: string | null | undefined, pw: string) =>
  hash ? argon2.verify(hash, pw).catch(() => false) : Promise.resolve(false);

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

export async function createSession(req: FastifyRequest, reply: FastifyReply, userId: Types.ObjectId, opts: { impersonatorId?: Types.ObjectId } = {}) {
  const token = randomBytes(32).toString('base64url');
  const ttl = opts.impersonatorId ? IMPERSONATION_HOURS * 3600_000 : SESSION_DAYS * 86400_000;
  const expiresAt = new Date(Date.now() + ttl);
  await Session.create({ _id: sha256(token), userId, expiresAt, impersonatorId: opts.impersonatorId ?? null, userAgent: req.headers['user-agent']?.slice(0, 200), ip: req.ip });
  reply.setCookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    domain: env.COOKIE_DOMAIN,
    expires: expiresAt,
    signed: false,
  });
  // The Android app (Phase 2) can't use cookies: it asks for the token explicitly
  return req.headers['x-client'] === 'mobile' ? token : undefined;
}

export async function destroySession(req: FastifyRequest, reply: FastifyReply) {
  const t = tokenFrom(req);
  if (t) await Session.deleteOne({ _id: sha256(t.token) });
  reply.clearCookie(SESSION_COOKIE, { path: '/', domain: env.COOKIE_DOMAIN });
}

function tokenFrom(req: FastifyRequest): { token: string; via: 'cookie' | 'bearer' } | null {
  const h = req.headers.authorization;
  if (h?.startsWith('Bearer ')) return { token: h.slice(7), via: 'bearer' };
  const c = req.cookies[SESSION_COOKIE];
  return c ? { token: c, via: 'cookie' } : null;
}

const UNSAFE = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/** preHandler: requires a logged-in user; loads user + business into req.auth. */
export async function requireAuth(req: FastifyRequest, reply: FastifyReply) {
  const t = tokenFrom(req);
  if (!t) return reply.code(401).send({ error: 'Not logged in' });

  // CSRF defence for cookie auth: state-changing requests must come from the dashboard origin
  if (t.via === 'cookie' && UNSAFE.has(req.method) && req.headers.origin !== env.APP_ORIGIN) {
    return reply.code(403).send({ error: 'Bad origin' });
  }

  const session = await Session.findById(sha256(t.token)).lean();
  if (!session || session.expiresAt < new Date()) return reply.code(401).send({ error: 'Session expired' });
  const user = await User.findById(session.userId);
  if (!user || user.deletedAt) return reply.code(401).send({ error: 'Account not found' });
  const business = await Business.findOne({ 'members.userId': user._id });
  if (!business) return reply.code(403).send({ error: 'No business on this account' });
  const role = (business.members.find((m) => String(m.userId) === String(user._id))?.role ?? 'staff') as AuthCtx['role'];
  req.auth = { user, business, role, via: t.via };
  // "Log in as" session: only valid while the admin behind it still exists and is still an admin
  if (session.impersonatorId) {
    const admin = await User.findById(session.impersonatorId);
    if (!admin || admin.deletedAt || admin.role !== 'admin') {
      await Session.deleteOne({ _id: session._id });
      return reply.code(401).send({ error: 'Session expired' });
    }
    req.auth.impersonator = admin;
  }
  // Suspended by a platform admin: read-only (they can still look, log out or delete the account)
  if (business.suspended && UNSAFE.has(req.method) && !req.url.startsWith('/me') && user.role !== 'admin') {
    return reply.code(403).send({ error: 'This account is suspended. Please contact support.' });
  }
}

/** preHandler (after requireAuth): platform admins only (users.role = 'admin', set with `pnpm make-admin`). */
export async function requireAdmin(req: FastifyRequest, reply: FastifyReply) {
  if (req.auth?.user.role !== 'admin') return reply.code(403).send({ error: 'Admins only' });
}

export async function createUserWithBusiness(opts: {
  email: string;
  name: string;
  businessName: string;
  passwordHash?: string;
  googleId?: string;
}) {
  const user = await User.create({ email: opts.email, name: opts.name, passwordHash: opts.passwordHash, googleId: opts.googleId });
  await Business.create({ ownerId: user._id, name: opts.businessName, members: [{ userId: user._id, role: 'owner' }] });
  return user;
}
