import { env } from './config';

export const PROCESS_QUEUE = 'process-design';
export interface ProcessJob {
  designId: string;
}
/** BullMQ connection options from REDIS_URL */
export function redisConnection() {
  const u = new URL(env.REDIS_URL);
  return {
    host: u.hostname,
    port: Number(u.port || 6379),
    password: u.password || undefined,
    username: u.username || undefined,
    maxRetriesPerRequest: null,
    // rediss:// (TLS) for hosted Redis such as Upstash; plain redis:// for local and private networks
    ...(u.protocol === 'rediss:' ? { tls: {} } : {}),
  };
}
