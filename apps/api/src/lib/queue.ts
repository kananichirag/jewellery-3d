import { Queue } from 'bullmq';
import { PROCESS_QUEUE, redisConnection, type ProcessJob } from '@j3d/server-core';

export const processQueue = new Queue<ProcessJob>(PROCESS_QUEUE, {
  connection: redisConnection(),
  defaultJobOptions: { attempts: 2, backoff: { type: 'exponential', delay: 5000 }, removeOnComplete: 500, removeOnFail: 1000 },
});
