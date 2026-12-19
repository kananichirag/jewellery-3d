import { connectDb, env } from '@j3d/server-core';
import { buildApp } from './app';
import { seedPlans } from './lib/plans';

await connectDb();
await seedPlans();
const app = await buildApp();
await app.listen({ port: env.PORT, host: '0.0.0.0' });

for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, async () => {
    await app.close();
    process.exit(0);
  });
}
