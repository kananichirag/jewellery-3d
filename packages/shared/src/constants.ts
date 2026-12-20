/** The 360° stage is always shown on white (product-photo style), in the studio and for buyers. */
export const STAGE_BACKGROUND = '#ffffff';

export const UPLOAD_CHUNK_SIZE = 4 * 1024 * 1024; // 4 MB upload chunks (stays under proxy limits such as Vercel's 4.5 MB)
export const VIEWER_CHUNK_SIZE = 256 * 1024; // 256 KB encrypted viewer chunks
export const VIEWER_TOKEN_TTL_S = 60;
export const ALLOWED_UPLOAD_EXT = ['glb', 'gltf', 'stl', 'obj', '3dm'] as const;
export type UploadExt = (typeof ALLOWED_UPLOAD_EXT)[number];

/** Public ID length for designs and share links (≈ 59 bits of entropy). */
export const PUBLIC_ID_LENGTH = 10;

export interface PlanFeatures {
  colourOptions: 'metal' | 'all';
  watermark: boolean;
  branding: boolean;
}

export interface PlanDef {
  code: 'free' | 'pro' | 'business';
  name: string;
  maxDesigns: number | null; // null = unlimited
  maxUploadMb: number;
  priceInr: number;
  features: PlanFeatures;
}

/** Default plans (prices TBD – MASTER_PLAN §5). Seeded into MongoDB. */
export const DEFAULT_PLANS: PlanDef[] = [
  { code: 'free', name: 'Free', maxDesigns: 5, maxUploadMb: 25, priceInr: 0, features: { colourOptions: 'metal', watermark: true, branding: false } },
  { code: 'pro', name: 'Pro', maxDesigns: 100, maxUploadMb: 100, priceInr: 0, features: { colourOptions: 'all', watermark: false, branding: true } },
  { code: 'business', name: 'Business', maxDesigns: null, maxUploadMb: 100, priceInr: 0, features: { colourOptions: 'all', watermark: false, branding: true } },
];
