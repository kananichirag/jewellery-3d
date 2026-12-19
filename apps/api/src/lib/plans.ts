import { DEFAULT_PLANS, type PlanDef } from '@j3d/shared';
import { Plan } from '@j3d/server-core';

let cache: Map<string, PlanDef> | null = null;

export async function seedPlans() {
  for (const p of DEFAULT_PLANS) {
    // Insert missing plans; never overwrite prices/limits edited in the DB
    await Plan.updateOne({ code: p.code }, { $setOnInsert: p }, { upsert: true });
  }
  cache = null;
}

export async function getPlan(code: string): Promise<PlanDef> {
  if (!cache) {
    const rows = await Plan.find().lean();
    cache = new Map(rows.map((r) => [r.code, r as unknown as PlanDef]));
  }
  return cache.get(code) ?? DEFAULT_PLANS[0]!;
}
