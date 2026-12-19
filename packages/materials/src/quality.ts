export type Quality = 'high' | 'fast';

/** "High" on desktops and new phones, "Fast" on older phones (MASTER_PLAN §8.1). */
export function detectQuality(): Quality {
  if (typeof navigator === 'undefined') return 'high';
  const nav = navigator as Navigator & { deviceMemory?: number };
  const mobile = /Android|iPhone|iPad|Mobile/i.test(nav.userAgent);
  const cores = nav.hardwareConcurrency ?? 4;
  const mem = nav.deviceMemory ?? 8;
  if (mobile && (cores <= 4 || mem <= 3)) return 'fast';
  if (!mobile && cores <= 2) return 'fast';
  return 'high';
}
