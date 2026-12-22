import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

/** Walk up from cwd to the repo root (folder with pnpm-workspace.yaml) and load .env from there. */
function findRoot(start = process.cwd()): string {
  let dir = start;
  while (dir !== dirname(dir)) {
    if (existsSync(resolve(dir, 'pnpm-workspace.yaml'))) return dir;
    dir = dirname(dir);
  }
  return start;
}
export const REPO_ROOT = findRoot();
dotenv.config({ path: resolve(REPO_ROOT, '.env'), quiet: true });

const b64key = z
  .string()
  .min(1, 'missing – generate with: openssl rand -base64 32')
  .refine((v) => Buffer.from(v, 'base64').length === 32, 'must be 32 bytes, base64');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  BRAND_NAME: z.string().default('GemOrbi'),
  PUBLIC_DOMAIN: z.string().default('yourdomain.com'),
  APP_ORIGIN: z.string().url(),
  API_ORIGIN: z.string().url(),
  VIEWER_ORIGIN: z.string().url(),
  COOKIE_DOMAIN: z.string().optional().transform((v) => v || undefined),
  MONGODB_URI: z
    .string()
    .regex(/^mongodb(\+srv)?:\/\//, 'must be a mongodb:// or mongodb+srv:// URI')
    .refine((v) => !v.includes('xxxxx') && !v.includes('USER:PASSWORD'), 'still the example value – paste your Atlas connection string (Atlas › Connect › Drivers)'),
  REDIS_URL: z.string().default('redis://127.0.0.1:6379'),
  MASTER_KEY: b64key,
  SESSION_SECRET: b64key,
  VIEWER_TOKEN_SECRET: b64key,
  STORAGE_DIR: z.string().default('./storage'),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().default('Brand <no-reply@yourdomain.com>'),
  GOOGLE_CLIENT_ID: z.string().optional(),
  CLAMAV_HOST: z.string().optional(),
  CLAMAV_PORT: z.coerce.number().default(3310),
  PORT: z.coerce.number().default(4000),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('❌ Invalid environment (.env):');
  for (const i of parsed.error.issues) console.error(`   ${i.path.join('.')}: ${i.message}`);
  process.exit(1);
}
export const env = parsed.data;
export const isProd = env.NODE_ENV === 'production';
export const masterKey = Buffer.from(env.MASTER_KEY, 'base64');
export const storageDir = resolve(REPO_ROOT, env.STORAGE_DIR);
