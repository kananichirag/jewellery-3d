/** pnpm db:check – test the MongoDB connection from .env (never prints the password). */
import mongoose from 'mongoose';
import { connectDb, disconnectDb } from './index';

try {
  await connectDb();
  await mongoose.connection.db!.admin().ping();
  console.log(`✔ MongoDB connected (database "${mongoose.connection.name}")`);
  await disconnectDb();
} catch (e) {
  const err = e as Error;
  console.error(`✘ MongoDB connection failed: ${err.name} – ${String(err.message).replace(/\/\/[^@]*@/, '//***@')}`);
  if (/auth/i.test(err.message)) console.error('  → Wrong username or password in MONGODB_URI (Atlas › Database Access).');
  if (/ENOTFOUND|ENODATA/.test(err.message)) console.error('  → Cluster address not found. Copy the string again from Atlas › Connect › Drivers.');
  if (/whitelist|IP|timed out|Server selection/i.test(err.message)) console.error('  → Your IP may not be allowed: Atlas › Network Access › Add Current IP Address.');
  process.exit(1);
}
