/** pnpm make-admin <email> [--remove] – give (or take away) Facetra admin console access. */
import { connectDb, disconnectDb } from './index';
import { User } from './models';

const [email, flag] = process.argv.slice(2);
if (!email) {
  console.error('Usage: pnpm make-admin you@example.com   (add --remove to take access away)');
  process.exit(1);
}
await connectDb();
const role = flag === '--remove' ? 'user' : 'admin';
const r = await User.updateOne({ email: email.toLowerCase().trim(), deletedAt: null }, { role });
console.log(r.matchedCount ? `✔ ${email} is now ${role === 'admin' ? 'an admin' : 'a normal user'}. Log out and in again.` : `✘ No account with ${email}. Sign up first.`);
await disconnectDb();
