/** Metal and stone presets. IDs are stable: they are stored in the DB and sent to viewers. */

export interface MetalPreset {
  id: string;
  label: string;
  color: string;
  roughness: number;
  /** Swatch colour shown on the button */
  swatch: string;
}

export interface StonePreset {
  id: string;
  label: string;
  color: string;
  ior: number;
  swatch: string;
}

export const METALS: MetalPreset[] = [
  { id: 'yg', label: 'Yellow gold', color: '#f5c46b', roughness: 0.12, swatch: '#e8b84d' },
  { id: 'rg', label: 'Rose gold', color: '#f2b49b', roughness: 0.12, swatch: '#e2a088' },
  { id: 'wg', label: 'White gold', color: '#e8e6e1', roughness: 0.1, swatch: '#dcdad4' },
  { id: 'pt', label: 'Platinum', color: '#d9d8d4', roughness: 0.14, swatch: '#c9c8c3' },
  { id: 'ag', label: 'Silver', color: '#f2f2f2', roughness: 0.16, swatch: '#e6e6e6' },
];

export const STONES: StonePreset[] = [
  { id: 'dia', label: 'Diamond', color: '#ffffff', ior: 2.42, swatch: '#f4f8ff' },
  { id: 'rub', label: 'Ruby', color: '#e0115f', ior: 1.77, swatch: '#c40d4f' },
  { id: 'eme', label: 'Emerald', color: '#3fbf7f', ior: 1.58, swatch: '#2e9e66' },
  { id: 'sap', label: 'Sapphire', color: '#2f5fd0', ior: 1.77, swatch: '#2448a8' },
  { id: 'ydi', label: 'Yellow diamond', color: '#ffe27a', ior: 2.42, swatch: '#f5d55a' },
  { id: 'pdi', label: 'Pink diamond', color: '#ffb6d0', ior: 2.42, swatch: '#f59bbd' },
];

export const METAL_IDS = METALS.map((m) => m.id);
export const STONE_IDS = STONES.map((s) => s.id);
export const metalById = (id: string) => METALS.find((m) => m.id === id) ?? METALS[0]!;
export const stoneById = (id: string) => STONES.find((s) => s.id === id) ?? STONES[0]!;
