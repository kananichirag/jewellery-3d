import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import Fastify from 'fastify';
import { ZodError } from 'zod';
import { env, isProd } from '@j3d/server-core';
import accountRoutes from './routes/account';
import authRoutes from './routes/auth';
import adminRoutes from './routes/admin';
import designRoutes from './routes/designs';
import uploadRoutes from './routes/uploads';
import viewerRoutes from './routes/viewer';

export async function buildApp() {
  const app = Fastify({
    logger: { level: isProd ? 'info' : 'debug', redact: ['req.headers.authorization', 'req.headers.cookie', 'req.headers["x-vt"]'] },
    trustProxy: isProd, // behind nginx in production
    bodyLimit: 1024 * 1024,
  });

  await app.register(helmet, { contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: 'same-site' } });
  await app.register(cookie, { secret: env.SESSION_SECRET });
  await app.register(cors, {
    origin: (origin, cb) => {
      // No Origin = same-origin/server-to-server/mobile app
      if (!origin || origin === env.APP_ORIGIN || origin === env.VIEWER_ORIGIN) return cb(null, true);
      cb(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Client', 'X-VT', 'X-VS'],
    maxAge: 600,
  });
  await app.register(rateLimit, { global: true, max: 300, timeWindow: '1 minute' });

  app.setErrorHandler((err, req, reply) => {
    if (err instanceof ZodError) {
      return reply.code(400).send({ error: err.issues[0]?.message ?? 'Invalid input', issues: err.issues });
    }
    const status = (err as { statusCode?: number }).statusCode ?? 500;
    if (status >= 500) req.log.error(err);
    reply.code(status).send({ error: status >= 500 ? "Something went wrong" : (err as Error).message });
  });

  app.get('/health', async () => ({ ok: true }));
  await app.register(authRoutes);
  await app.register(viewerRoutes);
  await app.register(accountRoutes);
  await app.register(uploadRoutes);
  await app.register(designRoutes);
  await app.register(adminRoutes);
  return app;
}
