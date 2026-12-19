import mongoose from 'mongoose';
import { env } from './config';

export async function connectDb(): Promise<typeof mongoose> {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 10_000, autoIndex: true });
  return mongoose;
}
export const disconnectDb = () => mongoose.disconnect();
