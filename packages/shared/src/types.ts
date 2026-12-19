import { z } from 'zod';
import { METAL_IDS, STONE_IDS } from './materials';

export type PartType = 'metal' | 'stone';
export type DesignStatus = 'processing' | 'draft' | 'published' | 'failed';
export type ProtectionLevel = 1 | 2 | 3;

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/);

/** Editor-side settings stored on the design (never sent to buyers as-is). */
export const designSettingsSchema = z.object({
  metalOptions: z.array(z.enum(METAL_IDS as [string, ...string[]])).min(1),
  stoneOptions: z.array(z.enum(STONE_IDS as [string, ...string[]])).min(1),
  defaultMetal: z.enum(METAL_IDS as [string, ...string[]]),
  defaultStone: z.enum(STONE_IDS as [string, ...string[]]),
  background: hexColor,
  autoRotate: z.boolean(),
  showEnquiry: z.boolean(),
});
export type DesignSettings = z.infer<typeof designSettingsSchema>;

export const DEFAULT_DESIGN_SETTINGS: DesignSettings = {
  metalOptions: ['yg', 'rg', 'wg'],
  stoneOptions: ['dia'],
  defaultMetal: 'yg',
  defaultStone: 'dia',
  background: '#ffffff',
  autoRotate: true,
  showEnquiry: true,
};

export const designPatchSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  category: z.string().trim().max(60).optional(),
  /** Price shown to buyers in ₹ (whole rupees); null hides it */
  price: z.number().int().min(0).max(1_000_000_000).nullable().optional(),
  settings: designSettingsSchema.partial().optional(),
  parts: z
    .array(
      z.object({
        meshKey: z.string().min(1).max(40),
        partType: z.enum(['metal', 'stone']),
        /** Locked colour (metal or stone id); null = follow the buyer's choice */
        material: z.enum([...METAL_IDS, ...STONE_IDS] as [string, ...string[]]).nullable().optional(),
      }),
    )
    .max(5000)
    .optional(),
});
export type DesignPatch = z.infer<typeof designPatchSchema>;

/**
 * The compiled, minimal config the public viewer receives.
 * No owner details, plan, internal IDs or phone numbers (MASTER_PLAN §9.3).
 * Short keys on purpose.
 */
export interface ViewerConfig {
  v: 1;
  /** Title shown in the viewer */
  t: string;
  /** Stone mesh keys; every other mesh is metal */
  s: string[];
  /** Allowed metals / stones; first entry is the default */
  m: string[];
  g: string[];
  /** Locked per-part colours (two-tone): meshKey → metal/stone id */
  o?: Record<string, string>;
  /** Background colour */
  bg: string;
  /** Auto rotate */
  ar: boolean;
  /** Enquiry button enabled */
  e: boolean;
  /** Business display (name, colour) – only if the plan allows branding */
  b: { n: string; c: string } | null;
  /** Show the platform watermark (free plan) */
  w: boolean;
  /** Price in ₹ set by the jeweller (optional) */
  p?: number;
  /** Jeweller's shop website for the "Back to shop" button (optional) */
  sh?: string;
}

export interface ViewerTokenResponse {
  token: string;
  /** base64 AES-256-GCM session key for the chunks */
  key: string;
  chunks: number;
  size: number;
}
