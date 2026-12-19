/** Compile the editor settings into the minimal public viewer config (MASTER_PLAN §9.3). */
import { DEFAULT_DESIGN_SETTINGS, STAGE_BACKGROUND, type DesignSettings, type ViewerConfig } from '@j3d/shared';
import type { PlanDef } from '@j3d/shared';

interface Input {
  title: string;
  settings: Partial<DesignSettings> | null | undefined;
  parts: { meshKey: string; partType: string; material?: string | null }[];
  business: { name: string; brandColor?: string | null; whatsapp?: string | null; website?: string | null };
  price?: number | null;
  plan: PlanDef;
}

const first = (list: string[], def: string) => [def, ...list.filter((x) => x !== def)];

export function compileViewerConfig({ title, settings, parts, business, plan, price }: Input): ViewerConfig {
  const s = { ...DEFAULT_DESIGN_SETTINGS, ...(settings ?? {}) };
  const metals = s.metalOptions.includes(s.defaultMetal) ? first(s.metalOptions, s.defaultMetal) : s.metalOptions;
  const stones = plan.features.colourOptions === 'all'
    ? (s.stoneOptions.includes(s.defaultStone) ? first(s.stoneOptions, s.defaultStone) : s.stoneOptions)
    : [s.defaultStone]; // Free plan: metal options only
  return {
    v: 1,
    t: title,
    s: parts.filter((p) => p.partType === 'stone').map((p) => p.meshKey),
    o: Object.fromEntries(parts.filter((p) => p.material).map((p) => [p.meshKey, p.material!])),
    m: metals,
    g: stones,
    bg: STAGE_BACKGROUND,
    ar: s.autoRotate,
    e: s.showEnquiry && !!business.whatsapp,
    b: plan.features.branding ? { n: business.name, c: business.brandColor || '#1f2937' } : null,
    w: plan.features.watermark,
    ...(typeof price === 'number' ? { p: price } : {}),
    ...(business.website ? { sh: business.website } : {}),
  };
}
