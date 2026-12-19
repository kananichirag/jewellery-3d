export interface Analytics {
  days: number;
  totals: { views: number; enquiries: number; conversion: number; designsLive: number };
  series: { date: string; views: number; enquiries: number }[];
  devices: Record<string, number>;
  designs: { id: string; title: string; status: string; hasThumbnail: boolean; views: number; enquiries: number; conversion: number }[];
}
export const pct = (f: number) => `${(f * 100).toFixed(f > 0 && f < 0.1 ? 1 : 0)}%`;
