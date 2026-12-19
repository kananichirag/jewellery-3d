/** Seed plans and (optionally) set a business's plan:  pnpm seed [email] [free|pro|business] */
import { Business, User, connectDb, disconnectDb } from '@j3d/server-core';
import { seedPlans } from './lib/plans';

await connectDb();
await seedPlans();
console.log('✔ plans seeded');
const [email, plan] = process.argv.slice(2);
if (email && plan) {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) console.error(`No user ${email}`);
  else {
    await Business.updateOne({ ownerId: user._id }, { planCode: plan });
    console.log(`✔ ${email} → ${plan}`);
  }
}
await disconnectDb();
